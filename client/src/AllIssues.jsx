import { useCallback, useEffect, useState } from "react";
import AppSidebar from "./AppSidebar.jsx";
import IssueFormModal from "./IssueFormModal.jsx";
import { usePreferences } from "./PreferencesContext.jsx";

const API_URL = "http://localhost:5001/api/v1/issues";

const timeFormatter = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

const formatDate = (date, dateFormat) => {
  if (!date) return "—";
  const value = new Date(date);
  if (Number.isNaN(value.getTime())) return "—";
  const dateOptions = dateFormat === "year-month-day"
    ? { year: "numeric", month: "2-digit", day: "2-digit" }
    : { day: "2-digit", month: "short", year: "numeric" };
  const locale = dateFormat === "month-day-year" ? "en-US" : "en-GB";

  return (
    <time className="issue-date" dateTime={value.toISOString()}>
      <span className="issue-date-day">{new Intl.DateTimeFormat(locale, dateOptions).format(value)}</span>
      <span className="issue-date-time">{timeFormatter.format(value)}</span>
    </time>
  );
};

const statusClass = (status) => status.toLowerCase().replaceAll(" ", "-");

function AllIssues({ sidebarCollapsed, onToggleSidebar }) {
  const { preferences } = usePreferences();
  const [issues, setIssues] = useState([]);
  const [filters, setFilters] = useState({ search: "", status: "", priority: "" });
  const [view, setView] = useState(preferences.defaultIssuesView);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: Number(preferences.issuesPerPage), totalPages: 0 });
  const [sort, setSort] = useState("newest");
  const [totalCount, setTotalCount] = useState(0);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [editingIssue, setEditingIssue] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchIssues = useCallback(async (selectedFilters, page, selectedSort, pageSize, signal) => {
    const query = new URLSearchParams();
    Object.entries(selectedFilters).forEach(([key, value]) => {
      if (value) query.set(key, value);
    });
    query.set("page", page);
    query.set("limit", pageSize);
    query.set("sort", selectedSort);

    setIsLoading(true);
    setError("");
    try {
      const queryString = query.toString();
      const response = await fetch(`${API_URL}${queryString ? `?${queryString}` : ""}`, { signal });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not load issues.");
      setIssues(result.data);
      setTotalCount(result.count);
      setPagination(result.pagination);
      if (result.pagination.page !== page) setCurrentPage(result.pagination.page);
    } catch (fetchError) {
      if (fetchError.name !== "AbortError") {
        setError(fetchError.message || "Could not load issues. Please try again.");
      }
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => fetchIssues(filters, currentPage, sort, Number(preferences.issuesPerPage), controller.signal),
      filters.search ? 300 : 0
    );
    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [fetchIssues, filters, currentPage, sort, preferences.issuesPerPage]);

  const refreshIssues = async () => {
    await fetchIssues(filters, currentPage, sort, Number(preferences.issuesPerPage));
  };

  const pageSize = Number(preferences.issuesPerPage);
  const pageCount = Math.max(1, pagination.totalPages || 0);

  const openEditForm = (issue) => {
    setSelectedIssue(null);
    setEditingIssue(issue);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingIssue(null);
  };

  const deleteIssue = async (issue) => {
    if (!window.confirm("Are you sure you want to delete this issue?")) return;
    try {
      const response = await fetch(`${API_URL}/${issue._id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Failed to delete issue.");
      setSelectedIssue(null);
      await refreshIssues();
    } catch (deleteError) {
      setError(deleteError.message || "Something went wrong while deleting the issue.");
    }
  };

  const issueContent = (issue) => (
    <>
      <h3>{issue.title}</h3>
      <p className="issue-description">{issue.description}</p>
      <div className="issue-card-badges">
        <span className={`badge priority-${issue.priority.toLowerCase()}`}>{issue.priority}</span>
        <span className={`badge status-${statusClass(issue.status)}`}>{issue.status}</span>
      </div>
      <div className="issue-card-created"><span>Created</span>{formatDate(issue.createdAt, preferences.dateFormat)}</div>
    </>
  );

  const openIssueOnKey = (event, issue) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setSelectedIssue(issue);
    }
  };

  return (
    <div className={`app density-${preferences.tableDensity}`}>
      <AppSidebar collapsed={sidebarCollapsed} onToggle={onToggleSidebar} />

      <main className="main">
        <div className="dashboard-header">
          <div>
            <h1>All Issues</h1>
            <p>Browse and manage every issue in your workspace.</p>
          </div>
          <button type="button" className="create-button" onClick={() => { setEditingIssue(null); setShowForm(true); }}>
            + Create Issue
          </button>
        </div>

        <section className="issues-section all-issues-section">
          <div className="all-issues-toolbar">
            <div className="issue-filters all-issues-filter-controls">
              <input
                type="search"
                aria-label="Search issues"
                placeholder="Search issues..."
                value={filters.search}
                onChange={(event) => { setCurrentPage(1); setFilters({ ...filters, search: event.target.value }); }}
              />
              <select aria-label="Filter by status" value={filters.status} onChange={(event) => { setCurrentPage(1); setFilters({ ...filters, status: event.target.value }); }}>
                <option value="">All statuses</option><option>Open</option><option>In Progress</option><option>Resolved</option><option>Closed</option>
              </select>
              <select aria-label="Filter by priority" value={filters.priority} onChange={(event) => { setCurrentPage(1); setFilters({ ...filters, priority: event.target.value }); }}>
                <option value="">All priorities</option><option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
              </select>
              <select aria-label="Sort issues" value={sort} onChange={(event) => { setCurrentPage(1); setSort(event.target.value); }}>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="priority-critical-low">Priority: Critical to Low</option>
                <option value="priority-low-critical">Priority: Low to Critical</option>
                <option value="status">Status</option>
              </select>
            </div>
            <div className="view-toggle" aria-label="Issue view">
              <button type="button" className={view === "table" ? "selected" : ""} aria-pressed={view === "table"} onClick={() => { setCurrentPage(1); setView("table"); }}>Table View</button>
              <button type="button" className={view === "cards" ? "selected" : ""} aria-pressed={view === "cards"} onClick={() => { setCurrentPage(1); setView("cards"); }}>Card View</button>
            </div>
          </div>

          {error && <div className="issues-error" role="alert">{error}<button type="button" onClick={refreshIssues}>Try again</button></div>}
          {isLoading ? (
            <p className="issues-message" role="status">Loading issues...</p>
          ) : issues.length === 0 ? (
            <p className="issues-message">No issues match your search and filters.</p>
          ) : view === "table" ? (
            <div className="issues-table-wrapper">
              <table className="issues-table all-issues-table">
                <thead><tr><th>Issue</th><th>Priority</th><th>Status</th><th>Created</th></tr></thead>
                <tbody>
                  {issues.map((issue) => (
                    <tr key={issue._id} className="clickable-issue" tabIndex={0} onClick={() => setSelectedIssue(issue)} onKeyDown={(event) => openIssueOnKey(event, issue)}>
                      <td><strong>{issue.title}</strong><p>{issue.description}</p></td>
                      <td><span className={`badge priority-${issue.priority.toLowerCase()}`}>{issue.priority}</span></td>
                      <td><span className={`badge status-${statusClass(issue.status)}`}>{issue.status}</span></td>
                      <td className="created-date-cell">{formatDate(issue.createdAt, preferences.dateFormat)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="issue-card-grid">
              {issues.map((issue) => (
                <article key={issue._id} className="issue-card issue-card-interactive" role="button" tabIndex={0} onClick={() => setSelectedIssue(issue)} onKeyDown={(event) => openIssueOnKey(event, issue)}>
                  {issueContent(issue)}
                  <span className="issue-card-hint">View issue details</span>
                </article>
              ))}
            </div>
          )}
          {!isLoading && (
            <div className="issues-pagination">
              <span>
                {totalCount === 0
                  ? "0 matching issues"
                  : `Showing ${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, totalCount)} of ${totalCount} matching issues`}
              </span>
              <div>
                <button type="button" disabled={currentPage <= 1} onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}>Previous</button>
                <span>Page {currentPage} of {pageCount}</span>
                <button type="button" disabled={totalCount === 0 || currentPage >= pageCount} onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))}>Next</button>
              </div>
            </div>
          )}
        </section>
      </main>

      {selectedIssue && (
        <div className="modal-overlay details-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedIssue(null); }}>
          <section className="details-modal" role="dialog" aria-modal="true" aria-labelledby="issue-details-title">
            <div className="form-header">
              <h2 id="issue-details-title">Issue Details</h2>
              <button className="close-button" type="button" aria-label="Close details" onClick={() => setSelectedIssue(null)}>×</button>
            </div>
            <dl className="issue-details-list">
              <div><dt>Issue ID</dt><dd className="issue-id">{selectedIssue._id}</dd></div>
              <div><dt>Title</dt><dd>{selectedIssue.title}</dd></div>
              <div><dt>Description</dt><dd className="details-description">{selectedIssue.description}</dd></div>
              <div><dt>Priority</dt><dd><span className={`badge priority-${selectedIssue.priority.toLowerCase()}`}>{selectedIssue.priority}</span></dd></div>
              <div><dt>Status</dt><dd><span className={`badge status-${statusClass(selectedIssue.status)}`}>{selectedIssue.status}</span></dd></div>
              <div><dt>Created</dt><dd>{formatDate(selectedIssue.createdAt, preferences.dateFormat)}</dd></div>
              <div><dt>Updated</dt><dd>{formatDate(selectedIssue.updatedAt, preferences.dateFormat)}</dd></div>
            </dl>
            <div className="details-actions">
              <button className="edit-button" type="button" onClick={() => openEditForm(selectedIssue)}>Edit</button>
              <button className="delete-button" type="button" onClick={() => deleteIssue(selectedIssue)}>Delete</button>
            </div>
          </section>
        </div>
      )}
      {showForm && <IssueFormModal key={editingIssue?._id || "new"} issue={editingIssue} defaultPriority={preferences.defaultIssuePriority} defaultStatus={preferences.defaultIssueStatus} onClose={closeForm} onSaved={refreshIssues} />}
    </div>
  );
}

export default AllIssues;
