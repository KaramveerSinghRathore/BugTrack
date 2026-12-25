import { useState } from "react";
import AppSidebar from "./AppSidebar.jsx";
import { DEFAULT_PREFERENCES, usePreferences } from "./PreferencesContext.jsx";

function SettingsPage({ sidebarCollapsed, onToggleSidebar }) {
  const { preferences, setPreferences } = usePreferences();
  const [draft, setDraft] = useState(preferences);
  const [feedback, setFeedback] = useState("");

  const updateSetting = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setFeedback("");
  };

  const saveSettings = (event) => {
    event.preventDefault();
    setPreferences({ ...draft, issuesPerPage: Number(draft.issuesPerPage) });
    setFeedback("Settings saved.");
  };

  const resetSettings = () => {
    const defaults = { ...DEFAULT_PREFERENCES };
    setDraft(defaults);
    setPreferences(defaults);
    setFeedback("Settings reset to defaults.");
  };

  return (
    <div className="app">
      <AppSidebar collapsed={sidebarCollapsed} onToggle={onToggleSidebar} />

      <main className="main">
        <header className="dashboard-header settings-header">
          <div>
            <h1>Settings</h1>
            <p>Choose how BugTrack looks and behaves for you.</p>
          </div>
        </header>

        <form className="settings-form" onSubmit={saveSettings}>
          <section className="settings-section">
            <div className="settings-section-heading">
              <h2>General</h2>
              <p>Set the starting values for new issues.</p>
            </div>
            <div className="settings-fields">
              <label className="settings-field">
                <span>Default issue priority</span>
                <select value={draft.defaultIssuePriority} onChange={(event) => updateSetting("defaultIssuePriority", event.target.value)}>
                  <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
                </select>
              </label>
              <label className="settings-field">
                <span>Default issue status</span>
                <select value={draft.defaultIssueStatus} onChange={(event) => updateSetting("defaultIssueStatus", event.target.value)}>
                  <option>Open</option><option>In Progress</option><option>Resolved</option><option>Closed</option>
                </select>
              </label>
            </div>
          </section>

          <section className="settings-section">
            <div className="settings-section-heading">
              <h2>Appearance</h2>
              <p>Choose a theme and table spacing.</p>
            </div>
            <div className="settings-fields">
              <label className="settings-field">
                <span>Theme</span>
                <select value={draft.theme} onChange={(event) => updateSetting("theme", event.target.value)}>
                  <option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option>
                </select>
              </label>
              <label className="settings-field">
                <span>Table density</span>
                <select value={draft.tableDensity} onChange={(event) => updateSetting("tableDensity", event.target.value)}>
                  <option value="compact">Compact</option><option value="comfortable">Comfortable</option>
                </select>
              </label>
            </div>
          </section>

          <section className="settings-section">
            <div className="settings-section-heading">
              <h2>Display preferences</h2>
              <p>Choose how issue lists and dates are shown.</p>
            </div>
            <div className="settings-fields">
              <label className="settings-field">
                <span>Issues per page</span>
                <select value={draft.issuesPerPage} onChange={(event) => updateSetting("issuesPerPage", event.target.value)}>
                  <option value="5">5</option><option value="10">10</option><option value="20">20</option>
                </select>
              </label>
              <label className="settings-field">
                <span>Date format</span>
                <select value={draft.dateFormat} onChange={(event) => updateSetting("dateFormat", event.target.value)}>
                  <option value="day-month-year">24 Dec 2026</option><option value="month-day-year">Dec 24, 2026</option><option value="year-month-day">2026-12-24</option>
                </select>
              </label>
              <label className="settings-field">
                <span>Default All Issues view</span>
                <select value={draft.defaultIssuesView} onChange={(event) => updateSetting("defaultIssuesView", event.target.value)}>
                  <option value="table">Table</option><option value="cards">Card</option>
                </select>
              </label>
            </div>
          </section>

          <div className="settings-actions">
            <div className="settings-feedback" role="status">{feedback}</div>
            <div className="settings-action-buttons">
              <button className="reset-button" type="button" onClick={resetSettings}>Reset to Defaults</button>
              <button className="create-button" type="submit">Save Settings</button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}

export default SettingsPage;
