import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `block px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
    isActive ? "bg-[var(--color-kerala-green)] text-white" : "text-black/65 hover:bg-black/5"
  }`;

export function AdminLayout({ basePath = "/admin", title = "Admin" }: { basePath?: string; title?: string }) {
  const { admin, logout } = useAuth();

  return (
    <div className="min-h-screen flex bg-[var(--color-paper)]">
      <aside className="w-60 shrink-0 border-r border-black/10 bg-white flex flex-col">
        <div className="px-5 py-6">
          <p className="font-display text-lg text-[var(--color-kerala-green)]">Onam 2026</p>
          <p className="text-xs text-black/45">{title}</p>
        </div>
        <nav className="flex-1 px-3 space-y-1">
          <NavLink to={basePath} end className={linkClass}>
            Dashboard
          </NavLink>
          <NavLink to={`${basePath}/payments`} className={linkClass}>
            Payments
          </NavLink>
          <NavLink to={`${basePath}/registrations`} className={linkClass}>
            Registrations
          </NavLink>
          <NavLink to={`${basePath}/tickets`} className={linkClass}>
            Tickets
          </NavLink>
          <NavLink to={`${basePath}/scanner`} className={linkClass}>
            Scanner
          </NavLink>
          <NavLink to={`${basePath}/checkins`} className={linkClass}>
            Check-ins
          </NavLink>
          <NavLink to={`${basePath}/reports`} className={linkClass}>
            Reports
          </NavLink>
          {basePath === "/super-admin" && (
            <>
              <div className="pt-3 pb-1 px-4 text-xs uppercase tracking-wide text-black/35">Configuration</div>
              <NavLink to={`${basePath}/event`} className={linkClass}>
                Event settings
              </NavLink>
              <NavLink to={`${basePath}/payment-settings`} className={linkClass}>
                Payment settings
              </NavLink>
              <NavLink to={`${basePath}/website`} className={linkClass}>
                Website content
              </NavLink>
              <NavLink to={`${basePath}/admins`} className={linkClass}>
                Admins
              </NavLink>
              <NavLink to={`${basePath}/scanners`} className={linkClass}>
                Scanners
              </NavLink>
              <NavLink to={`${basePath}/audit-logs`} className={linkClass}>
                Audit logs
              </NavLink>
            </>
          )}
        </nav>
        <div className="px-5 py-4 border-t border-black/10">
          <p className="text-sm font-medium truncate">{admin?.name}</p>
          <p className="text-xs text-black/45 truncate mb-3">{admin?.email}</p>
          <button
            onClick={() => logout()}
            className="text-sm font-medium text-[var(--color-areca)] hover:underline"
          >
            Log out
          </button>
        </div>
      </aside>
      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
    </div>
  );
}
