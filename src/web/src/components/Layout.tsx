import { NavLink, Outlet, useNavigate } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";

const MENTOR_NAV_ITEMS = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/students", label: "Students" },
  { to: "/sessions", label: "Sessions" },
  { to: "/grading", label: "Grading" },
];

const ADMIN_NAV_ITEMS = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/sessions", label: "Sessions" },
  { to: "/admin/modules", label: "Modules & Lessons" },
  { to: "/admin/skills", label: "Skills" },
  { to: "/admin/quizzes", label: "Quizzes" },
  { to: "/admin/questions", label: "Questions" },
];

export function Layout() {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const navItems = role === "admin" ? ADMIN_NAV_ITEMS : MENTOR_NAV_ITEMS;

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">Identify Studio Engine</div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-user">{user?.user_metadata?.full_name ?? user?.email}</div>
          <button className="btn btn-secondary" onClick={handleLogout} type="button">
            Log out
          </button>
        </div>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
