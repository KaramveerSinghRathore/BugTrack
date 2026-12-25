import { NavLink } from "react-router-dom";

const navItems = [
  { to: "/", label: "Dashboard", icon: "dashboard" },
  { to: "/issues", label: "All Issues", icon: "issues" },
  { to: "/settings", label: "Settings", icon: "settings" },
];

function NavigationIcon({ name }) {
  if (name === "dashboard") {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></svg>;
  }
  if (name === "issues") {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5h10a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2Z" /><path d="M8.5 9h7M8.5 12.5h7M8.5 16h4" /></svg>;
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" /><path d="m19 13.5 1.2.9-1.2 2.1-1.5-.5a7.3 7.3 0 0 1-1.5.9l-.3 1.6h-2.4l-.3-1.6a7.3 7.3 0 0 1-1.5-.9l-1.5.5-1.2-2.1 1.2-.9a7.8 7.8 0 0 1 0-1.8l-1.2-.9 1.2-2.1 1.5.5a7.3 7.3 0 0 1 1.5-.9l.3-1.6h2.4l.3 1.6a7.3 7.3 0 0 1 1.5.9l1.5-.5 1.2 2.1-1.2.9a7.8 7.8 0 0 1 0 1.8Z" /></svg>;
}

function AppSidebar({ collapsed, onToggle }) {
  return (
    <aside className={`sidebar${collapsed ? " sidebar-collapsed" : ""}`}>
      <div className="sidebar-brandbar">
        <div className="sidebar-brand">
          <span className="brand-mark" aria-hidden="true">B</span>
          <span className="brand-copy"><strong>BugTrack</strong><small>Issue workspace</small></span>
        </div>
        <button
          className="sidebar-toggle"
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          aria-controls="primary-navigation"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <span aria-hidden="true">•••</span>
        </button>
      </div>

      <nav className="sidebar-nav" id="primary-navigation" aria-label="Primary navigation">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
            aria-label={item.label}
            title={collapsed ? item.label : undefined}
          >
            <span className="sidebar-link-icon"><NavigationIcon name={item.icon} /></span>
            <span className="sidebar-link-label">{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}

export default AppSidebar;
