import assert from "node:assert/strict";
import { test } from "node:test";
import Issue from "../models/Issue.js";
import {
  createIssue,
  deleteIssue,
  getDashboardStats,
  getIssueById,
  getIssues,
  updateIssue,
} from "./issue.controller.js";
import errorHandler from "../middleware/errorHandler.js";

const invokeController = async (handler, { query = {}, body = {}, params = {} } = {}) => {
  const response = {
    statusCode: 0,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  await handler({ query, body, params }, response);
  return response;
};

const callController = (query) => invokeController(getIssues, { query });

const mockFind = (t, { count, records }) => {
  let filterUsed;
  let sortUsed;
  let skipUsed;
  let limitUsed;
  Issue.countDocuments = async (filter) => {
    filterUsed = filter;
    return count;
  };
  Issue.find = (filter) => {
    filterUsed = filter;
    const query = {
      sort(value) { sortUsed = value; return this; },
      skip(value) { skipUsed = value; return this; },
      limit(value) { limitUsed = value; return this; },
      then(resolve, reject) { return Promise.resolve(records).then(resolve, reject); },
    };
    return query;
  };
  t.after(() => {
    delete Issue.countDocuments;
    delete Issue.find;
  });
  return {
    get filter() { return filterUsed; },
    get sort() { return sortUsed; },
    get skip() { return skipUsed; },
    get limit() { return limitUsed; },
  };
};

const mockAggregate = (t, { count, records }) => {
  let filterUsed;
  let pipelineUsed;
  Issue.countDocuments = async (filter) => {
    filterUsed = filter;
    return count;
  };
  Issue.aggregate = async (pipeline) => {
    pipelineUsed = pipeline;
    return records;
  };
  t.after(() => {
    delete Issue.countDocuments;
    delete Issue.aggregate;
  });
  return {
    get filter() { return filterUsed; },
    get pipeline() { return pipelineUsed; },
  };
};

test("paginates the combined search, status, and priority result set", async (t) => {
  const records = Array.from({ length: 5 }, (_, index) => ({ _id: `issue-${index}` }));
  const model = mockFind(t, { count: 12, records });
  const response = await callController({
    search: "login error",
    status: "Open",
    priority: "Critical",
    page: "2",
    limit: "5",
    sort: "newest",
  });

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.count, 12);
  assert.deepEqual(response.body.data, records);
  assert.deepEqual(response.body.pagination, { page: 2, limit: 5, totalPages: 3 });
  assert.equal(model.filter.status, "Open");
  assert.equal(model.filter.priority, "Critical");
  assert.equal(model.filter.$or[0].title.$regex, "login error");
  assert.deepEqual(model.sort, { createdAt: -1 });
  assert.equal(model.skip, 5);
  assert.equal(model.limit, 5);
});

test("supports oldest-first sorting and a Settings page size of 20", async (t) => {
  const model = mockFind(t, { count: 21, records: [{ _id: "last" }] });
  const response = await callController({ page: "2", limit: "20", sort: "oldest" });

  assert.deepEqual(model.sort, { createdAt: 1 });
  assert.equal(model.skip, 20);
  assert.equal(model.limit, 20);
  assert.deepEqual(response.body.pagination, { page: 2, limit: 20, totalPages: 2 });
});

test("sorts priority from Critical to Low with pagination", async (t) => {
  const model = mockAggregate(t, { count: 8, records: [{ _id: "critical" }] });
  const response = await callController({ page: "2", limit: "5", sort: "priority-critical-low" });
  const stages = model.pipeline.map((stage) => Object.keys(stage)[0]);

  assert.deepEqual(stages, ["$match", "$addFields", "$sort", "$skip", "$limit", "$project"]);
  assert.deepEqual(model.pipeline[3], { $skip: 5 });
  assert.deepEqual(model.pipeline[4], { $limit: 5 });
  assert.deepEqual(response.body.pagination, { page: 2, limit: 5, totalPages: 2 });
});

test("sorts priority from Low to Critical", async (t) => {
  const model = mockAggregate(t, { count: 4, records: [{ _id: "low" }] });
  await callController({ page: "1", limit: "5", sort: "priority-low-critical" });
  const branches = model.pipeline[1].$addFields.sortOrder.$switch.branches;
  const orderedPriorities = branches.map((branch) => branch.case.$eq[1]);

  assert.deepEqual(orderedPriorities, ["Low", "Medium", "High", "Critical"]);
});

test("sorts status and returns a stable empty result", async (t) => {
  const model = mockAggregate(t, { count: 0, records: [] });
  const response = await callController({ page: "4", limit: "10", sort: "status", status: "Closed" });

  assert.equal(model.filter.status, "Closed");
  assert.deepEqual(response.body.data, []);
  assert.equal(response.body.count, 0);
  assert.deepEqual(response.body.pagination, { page: 1, limit: 10, totalPages: 0 });
});

test("keeps legacy Dashboard requests unpaginated and newest-first", async (t) => {
  const records = [{ _id: "one" }, { _id: "two" }];
  const model = mockFind(t, { count: 2, records });
  const response = await callController({});

  assert.deepEqual(response.body.data, records);
  assert.equal(response.body.count, 2);
  assert.equal(response.body.pagination, undefined);
  assert.deepEqual(model.sort, { createdAt: -1 });
  assert.equal(model.skip, undefined);
  assert.equal(model.limit, undefined);
});

test("treats regular-expression characters in search as literal text", async (t) => {
  const model = mockFind(t, { count: 0, records: [] });
  await callController({ search: "[auth]*" });

  assert.equal(model.filter.$or[0].title.$regex, "\\[auth\\]\\*");
});

test("creates an issue and returns the created record", async (t) => {
  const payload = { title: "Login fails", description: "Unexpected response", priority: "High", status: "Open" };
  const savedIssue = { _id: "new-id", ...payload };
  let receivedPayload;
  Issue.create = async (value) => { receivedPayload = value; return savedIssue; };
  t.after(() => delete Issue.create);

  const response = await invokeController(createIssue, { body: payload });
  assert.equal(response.statusCode, 201);
  assert.deepEqual(receivedPayload, payload);
  assert.deepEqual(response.body.data, savedIssue);
});

test("rejects invalid create fields with clear 400 responses before persistence", async (t) => {
  Issue.create = async () => {
    throw new Error("Invalid payload reached persistence");
  };
  t.after(() => delete Issue.create);

  const validBody = { title: "Issue title", description: "Issue description" };
  const invalidCases = [
    [{ ...validBody, title: "  " }, "title must be a string between 3 and 100 characters."],
    [{ ...validBody, title: 123 }, "title must be a string between 3 and 100 characters."],
    [{ ...validBody, title: "x".repeat(101) }, "title must be a string between 3 and 100 characters."],
    [{ ...validBody, description: "  " }, "description must be a non-empty string of at most 1000 characters."],
    [{ ...validBody, description: "x".repeat(1001) }, "description must be a non-empty string of at most 1000 characters."],
    [{ ...validBody, priority: "Urgent" }, "priority must be one of: Low, Medium, High, Critical."],
    [{ ...validBody, status: "Blocked" }, "status must be one of: Open, In Progress, Resolved, Closed."],
  ];

  for (const [body, message] of invalidCases) {
    const response = await invokeController(createIssue, { body });
    assert.equal(response.statusCode, 400);
    assert.deepEqual(response.body, { success: false, message });
  }
});

test("rejects a non-object create body", async () => {
  const response = await invokeController(createIssue, { body: null });
  assert.equal(response.statusCode, 400);
  assert.equal(response.body.message, "Request body must be a JSON object.");
});

test("reads an issue by id and reports a missing record", async (t) => {
  const savedIssue = { _id: "issue-id", title: "Login fails" };
  let requestedId;
  Issue.findById = async (id) => {
    requestedId = id;
    return id === savedIssue._id ? savedIssue : null;
  };
  t.after(() => delete Issue.findById);

  const found = await invokeController(getIssueById, { params: { id: savedIssue._id } });
  const missing = await invokeController(getIssueById, { params: { id: "missing" } });
  assert.equal(requestedId, "missing");
  assert.equal(found.statusCode, 200);
  assert.deepEqual(found.body.data, savedIssue);
  assert.equal(missing.statusCode, 404);
});

test("updates an issue with validators and reports a missing record", async (t) => {
  let updateArguments;
  Issue.findByIdAndUpdate = async (...args) => {
    updateArguments = args;
    return args[0] === "issue-id" ? { _id: args[0], ...args[1] } : null;
  };
  t.after(() => delete Issue.findByIdAndUpdate);
  const body = {
    title: "Updated title",
    description: "Updated description",
    priority: "High",
    status: "Resolved",
    _id: "attacker-id",
    createdAt: "2000-01-01T00:00:00.000Z",
    updatedAt: "2000-01-01T00:00:00.000Z",
    isAdmin: true,
  };

  const updated = await invokeController(updateIssue, { params: { id: "issue-id" }, body });
  const missing = await invokeController(updateIssue, { params: { id: "missing" }, body });
  assert.deepEqual(updateArguments, ["missing", {
    title: body.title,
    description: body.description,
    priority: body.priority,
    status: body.status,
  }, { new: true, runValidators: true }]);
  assert.equal(updated.statusCode, 200);
  assert.equal(updated.body.data.title, body.title);
  assert.equal(missing.statusCode, 404);
});

test("deletes an issue and reports a missing record", async (t) => {
  Issue.findByIdAndDelete = async (id) => id === "issue-id" ? { _id: id } : null;
  t.after(() => delete Issue.findByIdAndDelete);

  const deleted = await invokeController(deleteIssue, { params: { id: "issue-id" } });
  const missing = await invokeController(deleteIssue, { params: { id: "missing" } });
  assert.equal(deleted.statusCode, 200);
  assert.equal(deleted.body.success, true);
  assert.equal(missing.statusCode, 404);
});

test("returns dashboard totals for each status and critical priority", async (t) => {
  const counts = new Map([
    ["all", 12], ["Open", 4], ["In Progress", 3], ["Resolved", 2], ["Closed", 3], ["Critical", 5],
  ]);
  Issue.countDocuments = async (filter) => filter?.status
    ? counts.get(filter.status)
    : filter?.priority
      ? counts.get(filter.priority)
      : counts.get("all");
  t.after(() => delete Issue.countDocuments);

  const response = await invokeController(getDashboardStats);
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body.data, {
    totalIssues: 12,
    openIssues: 4,
    inProgressIssues: 3,
    resolvedIssues: 2,
    closedIssues: 3,
    criticalIssues: 5,
  });
});

test("maps Mongoose validation and cast errors to client responses", (t) => {
  const response = {
    statusCode: 0,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };

  errorHandler({ name: "ValidationError", stack: "validation test", errors: { title: { message: "Title is required" } } }, {}, response, () => {});
  assert.equal(response.statusCode, 400);
  assert.equal(response.body.message, "Title is required");

  errorHandler({ name: "CastError", stack: "cast test", message: "invalid id" }, {}, response, () => {});
  assert.equal(response.statusCode, 400);
  assert.equal(response.body.message, "Invalid resource ID");
});
