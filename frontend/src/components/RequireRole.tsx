import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Role } from "../types";
import { Spinner } from "./ui";

/**
 * IMPORTANT: this is a UX convenience only. Every privileged API endpoint
 * independently enforces role authorization server-side (see backend
 * middleware/auth.ts). Hiding a route here does not grant any security
 * property by itself.
 */
export function RequireRole({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const { admin, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex justify-center py-32 text-[var(--color-kerala-green)]">
        <Spinner size={28} />
      </div>
    );
  }

  if (!admin) return <Navigate to="/staff/login" replace />;
  if (!roles.includes(admin.role)) return <Navigate to="/staff/login" replace />;

  return <>{children}</>;
}
