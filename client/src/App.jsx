import "./App.css";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
import AppSidebar from "./AppSidebar.jsx";
import AllIssues from "./AllIssues.jsx";
import IssueFormModal from "./IssueFormModal.jsx";
import SettingsPage from "./SettingsPage.jsx";
import { PreferencesProvider, usePreferences } from "./PreferencesContext.jsx";

function DashboardPage({ sidebarCollapsed, onToggleSidebar }) {
  const { preferences } = usePreferences();
  // Dashboard statistics
  const [stats, setStats] = useState({
    totalIssues: 0,
    openIssues: 0,
    inProgressIssues: 0,
    resolvedIssues: 0,
  });
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState("");

  // Issues
  const [issues, setIssues] = useState([]);
  const [isLoadingIssues, setIsLoadingIssues] = useState(true);
  const [issuesError, setIssuesError] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    priority: "",
  });

  // Modal and form states
  const [showForm, setShowForm] = useState(false);
  const [editingIssue, setEditingIssue] = useState(null);

  // Fetch dashboard statistics
  const fetchStats = async () => {
    setIsLoadingStats(true);
    setStatsError("");
    try {
      const response = await fetch(
        "http://localhost:5001/api/v1/issues/dashboard/stats"
      );

      const result = await response.json();

      if (!response.ok) throw new Error(result.message || "Could not load dashboard statistics.");
      setStats(result.data);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      setStatsError(error.message || "Could not load dashboard statistics.");
    } finally {
      setIsLoadingStats(false);
    }
  };

  // Fetch issues using the selected filters
  const fetchIssues = useCallback(async (selectedFilters = filters, signal) => {
    setIsLoadingIssues(true);
    setIssuesError("");
    try {
      const query = new URLSearchParams();
      Object.entries(selectedFilters).forEach(([key, value]) => {
        if (value) query.set(key, value);
      });
      const queryString = query.toString();
      const response = await fetch(
        `http://localhost:5001/api/v1/issues${queryString ? `?${queryString}` : ""}`,
        { signal }
      );

      const result = await response.json();

      if (!response.ok) throw new Error(result.message || "Could not load issues.");
      setIssues(result.data);
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Error fetching issues:", error);
        setIssuesError(error.message || "Could not load issues.");
      }
    } finally {
      if (!signal?.aborted) setIsLoadingIssues(false);
    }
  }, [filters]);

  // Load dashboard statistics once
  useEffect(() => {
    const loadStats = async () => {
      await fetchStats();
    };

    loadStats();
  }, []);

  // Reload the issue list whenever search or filters change.
  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      fetchIssues(filters, controller.signal);
    }, filters.search ? 300 : 0);

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [fetchIssues, filters]);

  // Open modal for creating an issue
  const handleCreate = () => {
    setEditingIssue(null);
    setShowForm(true);
  };

  // Open modal for editing an issue
  const handleEdit = (issue) => {
    setEditingIssue(issue);
    setShowForm(true);
  };

  // Close modal
  const handleClose = () => {
    setShowForm(false);
    setEditingIssue(null);
  };

  const handleSaved = async () => {
    await Promise.all([fetchIssues(), fetchStats()]);
  };

  // Delete issue
  const handleDelete = async (issueId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this issue?"
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(
        `http://localhost:5001/api/v1/issues/${issueId}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        alert(result.message || "Failed to delete issue.");
        return;
      }

      if (result.success) {
        await fetchIssues();

        await fetchStats();
      }
    } catch (error) {
      console.error("Error deleting issue:", error);
      alert("Something went wrong while deleting the issue.");
    }
  };

  return (
    <div className={`app density-${preferences.tableDensity}`}>

      <AppSidebar collapsed={sidebarCollapsed} onToggle={onToggleSidebar} />

      {/* Main Content */}
      <main className="main">

        {/* Dashboard Header */}
        <div className="dashboard-header">
          <div>
            <h1>Dashboard</h1>
            <p>Welcome to your issue tracking workspace.</p>
          </div>

          <button
            className="create-button"
            onClick={handleCreate}
          >
            + Create Issue
          </button>
        </div>

        {/* Create / Edit Modal */}
        {showForm && <IssueFormModal key={editingIssue?._id || "new"} issue={editingIssue} defaultPriority={preferences.defaultIssuePriority} defaultStatus={preferences.defaultIssueStatus} onClose={handleClose} onSaved={handleSaved} />}

        {/* Dashboard Statistics */}
        {statsError && (
          <div className="issues-error dashboard-stats-error" role="alert">
            {statsError}
            <button type="button" onClick={fetchStats}>Try again</button>
          </div>
        )}
        <section className="stats">

          <div className="stat-card">
            <h3>Total Issues</h3>
            <p>{isLoadingStats ? "…" : stats.totalIssues}</p>
          </div>

          <div className="stat-card">
            <h3>Open Issues</h3>
            <p>{isLoadingStats ? "…" : stats.openIssues}</p>
          </div>

          <div className="stat-card">
            <h3>In Progress</h3>
            <p>{isLoadingStats ? "…" : stats.inProgressIssues}</p>
          </div>

          <div className="stat-card">
            <h3>Resolved</h3>
            <p>{isLoadingStats ? "…" : stats.resolvedIssues}</p>
          </div>

        </section>

        {/* Recent Issues */}
        <section className="issues-section">
          <h2>Recent Issues</h2>

          <div className="issue-filters">
            <input
              type="search"
              aria-label="Search issues"
              placeholder="Search issues..."
              value={filters.search}
              onChange={(e) =>
                setFilters({ ...filters, search: e.target.value })
              }
            />

            <select
              aria-label="Filter by status"
              value={filters.status}
              onChange={(e) =>
                setFilters({ ...filters, status: e.target.value })
              }
            >
              <option value="">All statuses</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </select>

            <select
              aria-label="Filter by priority"
              value={filters.priority}
              onChange={(e) =>
                setFilters({ ...filters, priority: e.target.value })
              }
            >
              <option value="">All priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>

          <div className="issues-table-wrapper">
            <table className="issues-table">

              <thead>
                <tr>
                  <th>Issue</th>
                  <th>Priority</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {isLoadingIssues ? (
                  <tr><td colSpan="3" className="empty-issues" role="status">Loading issues...</td></tr>
                ) : issuesError ? (
                  <tr><td colSpan="3" className="empty-issues" role="alert">{issuesError} <button type="button" className="retry-inline-button" onClick={() => fetchIssues()}>Try again</button></td></tr>
                ) : issues.length === 0 ? (
                  <tr>
                    <td colSpan="3" className="empty-issues">
                      No issues match your search and filters.
                    </td>
                  </tr>
                ) : issues.map((issue) => (
                  <tr key={issue._id}>

                    <td>
                      <strong>{issue.title}</strong>
                      <p>{issue.description}</p>

                      <button
                        type="button"
                        onClick={() => handleEdit(issue)}
                        className="edit-button"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(issue._id)}
                        className="delete-button"
                      >
                        Delete
                      </button>
                    </td>

                    <td>
                      <span
                        className={`badge priority-${issue.priority.toLowerCase()}`}
                      >
                        {issue.priority}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`badge status-${issue.status
                          .toLowerCase()
                          .replace(" ", "-")}`}
                      >
                        {issue.status}
                      </span>
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        </section>

      </main>
    </div>
  );
}

function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const toggleSidebar = () => setSidebarCollapsed((collapsed) => !collapsed);

  return (
    <PreferencesProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<DashboardPage sidebarCollapsed={sidebarCollapsed} onToggleSidebar={toggleSidebar} />} />
          <Route path="/issues" element={<AllIssues sidebarCollapsed={sidebarCollapsed} onToggleSidebar={toggleSidebar} />} />
          <Route path="/settings" element={<SettingsPage sidebarCollapsed={sidebarCollapsed} onToggleSidebar={toggleSidebar} />} />
        </Routes>
      </BrowserRouter>
    </PreferencesProvider>
  );
}

export default App;
