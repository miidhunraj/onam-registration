import { useEffect, useState } from "react";
import { fetchAuditLogs, AuditLogEntry } from "../../services/superAdminApi";
import { Spinner } from "../../components/ui";

export default function SuperAdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAuditLogs()
      .then((r) => setLogs(r.logs))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-32 text-[var(--color-kerala-green)]">
        <Spinner size={28} />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl">
      <h1 className="font-display text-3xl text-[var(--color-kerala-green)] mb-1">Audit logs</h1>
      <p className="text-black/50 mb-8">Every privileged action, recorded automatically.</p>

      <div className="rounded-2xl border border-black/10 bg-white overflow-hidden">
        {logs.map((l) => (
          <div key={l.auditId} className="px-5 py-3 border-b border-black/5 last:border-0 text-sm">
            <div className="flex justify-between">
              <span className="font-medium">{l.action.replace(/_/g, " ")}</span>
              <span className="text-black/40">{new Date(l.createdAt).toLocaleString()}</span>
            </div>
            <p className="text-black/45 text-xs">
              {l.entityType} {l.entityId} by {l.role}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
