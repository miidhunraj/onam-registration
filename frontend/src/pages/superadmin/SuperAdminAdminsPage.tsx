import { useEffect, useState } from "react";
import {
  fetchAdmins,
  createAdminAccount,
  setAdminActive,
  resetAdminPassword,
  AdminAccount,
} from "../../services/superAdminApi";
import { Field, inputClass, Spinner, StatusBadge } from "../../components/ui";
import { ApiError } from "../../api/client";

export default function SuperAdminAdminsPage() {
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"ADMIN" | "SUPER_ADMIN">("ADMIN");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function load() {
    setLoading(true);

    fetchAdmins()
      .then((r) => setAdmins(r.admins))
      .catch((e) => {
        setError(
          e instanceof ApiError
            ? e.message
            : "Could not load admin accounts."
        );
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate() {
    setCreating(true);
    setError(null);
    setNotice(null);

    try {
      const res = await createAdminAccount({
        name: name.trim(),
        email: email.trim(),
        role,
        password: password.trim() || undefined,
      });

      if (password.trim()) {
        setNotice(
          `Account created successfully for ${email.trim()}. The password you entered is now active.`
        );
      } else {
        setNotice(
          `Account created successfully. Temporary password: ${res.temporaryPassword}`
        );
      }

      setName("");
      setEmail("");
      setRole("ADMIN");
      setPassword("");
      setShowPassword(false);

      load();
    } catch (e) {
      setError(
        e instanceof ApiError
          ? e.message
          : "Could not create account."
      );
    } finally {
      setCreating(false);
    }
  }

  async function toggleActive(admin: AdminAccount) {
    setError(null);
    setNotice(null);

    try {
      await setAdminActive(admin.adminId, !admin.active);

      setNotice(
        `${admin.email} has been ${
          admin.active ? "disabled" : "enabled"
        }.`
      );

      load();
    } catch (e) {
      setError(
        e instanceof ApiError
          ? e.message
          : "Could not update admin status."
      );
    }
  }

  async function handleResetPassword(admin: AdminAccount) {
    setError(null);
    setNotice(null);

    try {
      const res = await resetAdminPassword(admin.adminId);

      setNotice(
        `New temporary password for ${admin.email}: ${res.temporaryPassword}`
      );
    } catch (e) {
      setError(
        e instanceof ApiError
          ? e.message
          : "Could not reset password."
      );
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-32 text-[var(--color-kerala-green)]">
        <Spinner size={28} />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl">
      <h1 className="font-display text-3xl text-[var(--color-kerala-green)] mb-1">
        Admin accounts
      </h1>

      <p className="text-black/50 mb-8">
        Only Super Admin can create or manage privileged accounts.
      </p>

      {notice && (
        <div className="mb-4 text-sm text-[var(--color-leaf)] bg-[var(--color-leaf)]/10 rounded-lg px-4 py-3 break-all">
          {notice}
        </div>
      )}

      {error && (
        <div className="mb-4 text-sm text-[var(--color-areca)] bg-[var(--color-areca)]/10 rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-black/10 bg-white p-6 mb-8">
        <h2 className="font-display text-xl text-[var(--color-kerala-green)] mb-4">
          Create account
        </h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <Field label="Name" htmlFor="newName">
            <input
              id="newName"
              className={inputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              autoComplete="off"
            />
          </Field>

          <Field label="Email" htmlFor="newEmail">
            <input
              id="newEmail"
              type="email"
              className={inputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              autoComplete="off"
            />
          </Field>

          <Field label="Role" htmlFor="newRole">
            <select
              id="newRole"
              className={inputClass}
              value={role}
              onChange={(e) =>
                setRole(e.target.value as "ADMIN" | "SUPER_ADMIN")
              }
            >
              <option value="ADMIN">Admin</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
          </Field>

          <Field label="Password" htmlFor="newPassword">
            <div className="relative">
              <input
                id="newPassword"
                type={showPassword ? "text" : "password"}
                className={`${inputClass} pr-16`}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Optional"
                autoComplete="new-password"
              />

              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--color-kerala-green)] hover:underline"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </Field>
        </div>

        <p className="text-xs text-black/45 mb-4">
          Leave the password empty to automatically generate a secure
          temporary password.
        </p>

        <button
          onClick={handleCreate}
          disabled={
            creating ||
            !name.trim() ||
            !email.trim()
          }
          className="rounded-full bg-[var(--color-kerala-green)] text-white px-5 py-2.5 text-sm font-medium disabled:opacity-60"
        >
          {creating ? "Creating..." : "Create account"}
        </button>
      </div>

      <div className="rounded-2xl border border-black/10 bg-white overflow-hidden">
        {admins.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-black/45">
            No admin accounts found.
          </div>
        ) : (
          admins.map((admin) => (
            <div
              key={admin.adminId}
              className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 px-5 py-4 border-b border-black/5 last:border-0"
            >
              <div className="min-w-0">
                <p className="font-medium truncate">
                  {admin.name}
                </p>

                <p className="text-xs text-black/45 truncate">
                  {admin.email}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge
                  label={admin.role.replace("_", " ")}
                  tone={
                    admin.role === "SUPER_ADMIN"
                      ? "success"
                      : "neutral"
                  }
                />

                <StatusBadge
                  label={admin.active ? "Active" : "Disabled"}
                  tone={
                    admin.active
                      ? "success"
                      : "danger"
                  }
                />

                <button
                  onClick={() => handleResetPassword(admin)}
                  className="text-xs font-medium text-[var(--color-kerala-green)] hover:underline"
                >
                  Reset password
                </button>

                <button
                  onClick={() => toggleActive(admin)}
                  className="text-xs font-medium text-[var(--color-areca)] hover:underline"
                >
                  {admin.active ? "Disable" : "Enable"}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}