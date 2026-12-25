
import Issue from "../models/Issue.js";

// Create a new issue
export const createIssue = async (req, res) => {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return res.status(400).json({
      success: false,
      message: "Request body must be a JSON object.",
    });
  }

  const { title, description, priority, status } = req.body;
  const normalizedTitle = typeof title === "string" ? title.trim() : "";
  const normalizedDescription = typeof description === "string" ? description.trim() : "";

  if (normalizedTitle.length < 3 || normalizedTitle.length > 100) {
    return res.status(400).json({
      success: false,
      message: "title must be a string between 3 and 100 characters.",
    });
  }

  if (!normalizedDescription || normalizedDescription.length > 1000) {
    return res.status(400).json({
      success: false,
      message: "description must be a non-empty string of at most 1000 characters.",
    });
  }

  const priorities = ["Low", "Medium", "High", "Critical"];
  if (priority !== undefined && !priorities.includes(priority)) {
    return res.status(400).json({
      success: false,
      message: `priority must be one of: ${priorities.join(", ")}.`,
    });
  }

  const statuses = ["Open", "In Progress", "Resolved", "Closed"];
  if (status !== undefined && !statuses.includes(status)) {
    return res.status(400).json({
      success: false,
      message: `status must be one of: ${statuses.join(", ")}.`,
    });
  }

  const issue = await Issue.create({
    title: normalizedTitle,
    description: normalizedDescription,
    priority,
    status,
  });

  res.status(201).json({
    success: true,
    message: "Issue created successfully",
    data: issue,
  });
};

// Get all issues with search and filters
export const getIssues = async (req, res) => {
  const { search, status, priority } = req.query;
  const supportedSorts = new Set([
    "newest",
    "oldest",
    "priority-critical-low",
    "priority-low-critical",
    "status",
  ]);
  const requestedSort = supportedSorts.has(req.query.sort)
    ? req.query.sort
    : "newest";
  const paginationEnabled = req.query.page !== undefined || req.query.limit !== undefined;
  const parsedPage = Number.parseInt(req.query.page, 10);
  const requestedPage = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const parsedLimit = Number.parseInt(req.query.limit, 10);
  const limit = [5, 10, 20].includes(parsedLimit) ? parsedLimit : 10;

  const filter = {};

  // Search by title or description
  if (search) {
    const literalSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { title: { $regex: literalSearch, $options: "i" } },
      { description: { $regex: literalSearch, $options: "i" } },
    ];
  }

  // Filter by status
  if (status) {
    filter.status = status;
  }

  // Filter by priority
  if (priority) {
    filter.priority = priority;
  }

  const count = await Issue.countDocuments(filter);
  const totalPages = paginationEnabled ? Math.ceil(count / limit) : undefined;
  const page = paginationEnabled && totalPages > 0
    ? Math.min(requestedPage, totalPages)
    : 1;
  const offset = paginationEnabled ? (page - 1) * limit : 0;

  let issues;
  if (requestedSort === "priority-critical-low" || requestedSort === "priority-low-critical" || requestedSort === "status") {
    let branches;
    let direction = 1;
    if (requestedSort === "priority-critical-low") {
      branches = [
        { case: { $eq: ["$priority", "Critical"] }, then: 0 },
        { case: { $eq: ["$priority", "High"] }, then: 1 },
        { case: { $eq: ["$priority", "Medium"] }, then: 2 },
        { case: { $eq: ["$priority", "Low"] }, then: 3 },
      ];
    } else if (requestedSort === "priority-low-critical") {
      branches = [
        { case: { $eq: ["$priority", "Low"] }, then: 0 },
        { case: { $eq: ["$priority", "Medium"] }, then: 1 },
        { case: { $eq: ["$priority", "High"] }, then: 2 },
        { case: { $eq: ["$priority", "Critical"] }, then: 3 },
      ];
    } else {
      branches = [
        { case: { $eq: ["$status", "Open"] }, then: 0 },
        { case: { $eq: ["$status", "In Progress"] }, then: 1 },
        { case: { $eq: ["$status", "Resolved"] }, then: 2 },
        { case: { $eq: ["$status", "Closed"] }, then: 3 },
      ];
      direction = 1;
    }

    const pipeline = [
      { $match: filter },
      { $addFields: { sortOrder: { $switch: { branches, default: 99 } } } },
      { $sort: { sortOrder: direction, createdAt: -1 } },
    ];
    if (paginationEnabled) pipeline.push({ $skip: offset }, { $limit: limit });
    pipeline.push({ $project: { sortOrder: 0 } });
    issues = await Issue.aggregate(pipeline);
  } else {
    const sort = requestedSort === "oldest" ? { createdAt: 1 } : { createdAt: -1 };
    let issueQuery = Issue.find(filter).sort(sort);
    if (paginationEnabled) issueQuery = issueQuery.skip(offset).limit(limit);
    issues = await issueQuery;
  }

  res.status(200).json({
    success: true,
    count,
    data: issues,
    ...(paginationEnabled && {
      pagination: {
        page,
        limit,
        totalPages: totalPages || 0,
      },
    }),
  });
};
// Get a single issue by ID
export const getIssueById = async (req, res) => {
  const issue = await Issue.findById(req.params.id);

  if (!issue) {
    return res.status(404).json({
      success: false,
      message: "Issue not found",
    });
  }

  res.status(200).json({
    success: true,
    data: issue,
  });
};
// Update an existing issue
export const updateIssue = async (req, res) => {
  const allowedFields = ["title", "description", "priority", "status"];
  const updates = {};
  const requestBody = req.body && typeof req.body === "object" && !Array.isArray(req.body)
    ? req.body
    : {};

  for (const field of allowedFields) {
    if (Object.hasOwn(requestBody, field)) updates[field] = requestBody[field];
  }

  const issue = await Issue.findByIdAndUpdate(
    req.params.id,
    updates,
    {
      new: true,
      runValidators: true,
    }
  );

  if (!issue) {
    return res.status(404).json({
      success: false,
      message: "Issue not found",
    });
  }

  res.status(200).json({
    success: true,
    message: "Issue updated successfully",
    data: issue,
  });
};
// Delete an existing issue
export const deleteIssue = async (req, res) => {
  const issue = await Issue.findByIdAndDelete(req.params.id);

  if (!issue) {
    return res.status(404).json({
      success: false,
      message: "Issue not found",
    });
  }

  res.status(200).json({
    success: true,
    message: "Issue deleted successfully",
  });
};
// Get dashboard statistics
export const getDashboardStats = async (req, res) => {
  const totalIssues = await Issue.countDocuments();

  const openIssues = await Issue.countDocuments({ status: "Open" });
  const inProgressIssues = await Issue.countDocuments({
    status: "In Progress",
  });
  const resolvedIssues = await Issue.countDocuments({
    status: "Resolved",
  });
  const closedIssues = await Issue.countDocuments({ status: "Closed" });
  const criticalIssues = await Issue.countDocuments({
    priority: "Critical",
  });

  res.status(200).json({
    success: true,
    data: {
      totalIssues,
      openIssues,
      inProgressIssues,
      resolvedIssues,
      closedIssues,
      criticalIssues,
    },
  });
};
