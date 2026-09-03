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
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function load() {
    setLoading(true);
    fetchAdmins()
      .then((r) => setAdmins(r.admins))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  async function handleCreate() {
    setCreating(true);
    setError(null);
    try {
      const res = await createAdminAccount({ name, email, role });
      setNotice(`Account created. Temporary password: ${res.temporaryPassword}`);
      setName("");
      setEmail("");
      load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not create account.");
    } finally {
      setCreating(false);
    }
  }

  async function toggleActive(admin: AdminAccount) {
    await setAdminActive(admin.adminId, !admin.active);
    load();
  }

  async function handleResetPassword(admin: AdminAccount) {
    const res = await resetAdminPassword(admin.adminId);
    setNotice(`New temporary password for ${admin.email}: ${res.temporaryPassword}`);
  }

  if (loading) {
    return (
      <div className="flex justify-center py-32 text-[var(--color-kerala-green)]">
        <Spinner size={28} />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="font-display text-3xl text-[var(--color-kerala-green)] mb-1">Admin accounts</h1>
      <p className="text-black/50 mb-8">Only Super Admin can create or manage privileged accounts.</p>

      {notice && <p className="mb-4 text-sm text-[var(--color-leaf)] bg-[var(--color-leaf)]/10 rounded-lg px-4 py-3 break-all">{notice}</p>}
      {error && <p className="mb-4 text-sm text-[var(--color-areca)] bg-[var(--color-areca)]/10 rounded-lg px-4 py-3">{error}</p>}

      <div className="rounded-2xl border border-black/10 bg-white p-6 mb-8">
        <h2 className="font-display text-xl text-[var(--color-kerala-green)] mb-4">Create account</h2>
        <div className="grid sm:grid-cols-3 gap-4 mb-4">
          <Field label="Name" htmlFor="newName">
            <input id="newName" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Email" htmlFor="newEmail">
            <input id="newEmail" type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Role" htmlFor="newRole">
            <select id="newRole" className={inputClass} value={role} onChange={(e) => setRole(e.target.value as "ADMIN" | "SUPER_ADMIN")}>
              <option value="ADMIN">Admin</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
          </Field>
        </div>
        <button
          onClick={handleCreate}
          disabled={creating || !name || !email}
          className="rounded-full bg-[var(--color-kerala-green)] text-white px-5 py-2.5 text-sm font-medium disabled:opacity-60"
        >
          Create account
        </button>
      </div>

      <div className="rounded-2xl border border-black/10 bg-white overflow-hidden">
        {admins.map((a) => (
          <div key={a.adminId} className="flex items-center justify-between px-5 py-4 border-b border-black/5 last:border-0">
            <div>
              <p className="font-medium">{a.name}</p>
              <p className="text-xs text-black/45">{a.email}</p>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge label={a.role.replace("_", " ")} tone={a.role === "SUPER_ADMIN" ? "success" : "neutral"} />
              <StatusBadge label={a.active ? "Active" : "Disabled"} tone={a.active ? "success" : "danger"} />
              <button onClick={() => handleResetPassword(a)} className="text-xs font-medium text-[var(--color-kerala-green)] hover:underline">
                Reset password
              </button>
              <button onClick={() => toggleActive(a)} className="text-xs font-medium text-[var(--color-areca)] hover:underline">
                {a.active ? "Disable" : "Enable"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
