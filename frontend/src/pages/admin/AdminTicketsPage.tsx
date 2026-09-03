import { useEffect, useMemo, useState } from "react";
import { fetchAdminTickets, cancelTicket, TicketRow } from "../../services/adminApi";
import { formatPaise } from "../../types";
import { StatusBadge, Spinner } from "../../components/ui";
import { ApiError } from "../../api/client";

const TONE_MAP: Record<string, "pending" | "success" | "danger" | "neutral"> = {
  ISSUED: "pending",
  CHECKED_IN: "success",
  CANCELLED: "danger",
  REFUNDED: "neutral",
  EXPIRED: "neutral",
};

export default function AdminTicketsPage() {
  const [rows, setRows] = useState<TicketRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function load() {
    setLoading(true);
    fetchAdminTickets()
      .then((r) => setRows(r.tickets))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.ticketNumber.toLowerCase().includes(q) ||
        r.attendeeName.toLowerCase().includes(q) ||
        r.registrationNumber.toLowerCase().includes(q)
    );
  }, [rows, query]);

  async function handleCancel(ticketId: string) {
    if (!window.confirm("Cancel this ticket? It will no longer be valid for entry.")) return;
    setBusyId(ticketId);
    setError(null);
    try {
      await cancelTicket(ticketId);
      load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not cancel ticket.");
    } finally {
      setBusyId(null);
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
    <div className="p-8 max-w-6xl">
      <h1 className="font-display text-3xl text-[var(--color-kerala-green)] mb-1">Tickets</h1>
      <p className="text-black/50 mb-6">{rows.length} issued</p>

      {error && <p className="mb-4 text-sm text-[var(--color-areca)] bg-[var(--color-areca)]/10 rounded-lg px-4 py-3">{error}</p>}

      <input
        placeholder="Search by ticket number, name, or registration number"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full max-w-md mb-6 rounded-lg border border-black/15 px-4 py-2.5 text-sm"
      />

      <div className="rounded-2xl border border-black/10 bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-black/45 border-b border-black/10">
              <th className="px-5 py-3 font-medium">Ticket No.</th>
              <th className="px-5 py-3 font-medium">Attendee</th>
              <th className="px-5 py-3 font-medium">Amount</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Check-in</th>
              <th className="px-5 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((t) => (
              <tr key={t.ticketId} className="border-b border-black/5 last:border-0">
                <td className="px-5 py-3 font-medium">{t.ticketNumber}</td>
                <td className="px-5 py-3">{t.attendeeName}</td>
                <td className="px-5 py-3">{formatPaise(t.amountPaidPaise)}</td>
                <td className="px-5 py-3">
                  <StatusBadge label={t.status.replace("_", " ")} tone={TONE_MAP[t.status] ?? "neutral"} />
                </td>
                <td className="px-5 py-3 text-black/50">{t.checkedInGate || "—"}</td>
                <td className="px-5 py-3 text-right">
                  {t.status === "ISSUED" && (
                    <button
                      onClick={() => handleCancel(t.ticketId)}
                      disabled={busyId === t.ticketId}
                      className="text-xs font-medium text-[var(--color-areca)] hover:underline disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
