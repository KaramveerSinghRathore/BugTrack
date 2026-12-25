import { useState } from "react";

const API_URL = "http://localhost:5001/api/v1/issues";

function IssueFormModal({ issue, defaultPriority = "Low", defaultStatus = "Open", onClose, onSaved }) {
  const [formData, setFormData] = useState({
    title: issue?.title || "",
    description: issue?.description || "",
    priority: issue?.priority || defaultPriority,
    status: issue?.status || defaultStatus,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!formData.title.trim() || !formData.description.trim()) {
      setError("Please enter both title and description.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      const response = await fetch(
        issue ? `${API_URL}/${issue._id}` : API_URL,
        {
          method: issue ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        }
      );
      const result = await response.json();
      if (!response.ok) {
        setError(result.message || "Failed to save issue.");
        return;
      }

      await onSaved(result.data);
      onClose();
    } catch (requestError) {
      console.error("Error saving issue:", requestError);
      setError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <div className="form-container" role="dialog" aria-modal="true" aria-labelledby="issue-form-title">
        <div className="form-header">
          <h2 id="issue-form-title">{issue ? "Edit Issue" : "Create New Issue"}</h2>
          <button className="close-button" onClick={onClose} type="button" aria-label="Close">×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="issue-title">Issue Title</label>
            <input id="issue-title" type="text" placeholder="Enter issue title" maxLength={100} value={formData.title} onChange={(event) => setFormData({ ...formData, title: event.target.value })} />
          </div>
          <div className="form-group">
            <label htmlFor="issue-description">Description</label>
            <textarea id="issue-description" placeholder="Describe the issue" maxLength={1000} value={formData.description} onChange={(event) => setFormData({ ...formData, description: event.target.value })} />
          </div>
          <div className="form-group">
            <label htmlFor="issue-priority">Priority</label>
            <select id="issue-priority" value={formData.priority} onChange={(event) => setFormData({ ...formData, priority: event.target.value })}>
              <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="issue-status">Status</label>
            <select id="issue-status" value={formData.status} onChange={(event) => setFormData({ ...formData, status: event.target.value })}>
              <option>Open</option><option>In Progress</option><option>Resolved</option><option>Closed</option>
            </select>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="create-button" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : issue ? "Update Issue" : "Save Issue"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default IssueFormModal;
