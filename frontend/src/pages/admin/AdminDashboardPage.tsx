import { useEffect, useState } from "react";
import { fetchAdminDashboard, DashboardStats } from "../../services/adminApi";
import { formatPaise } from "../../types";
import { Spinner } from "../../components/ui";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [eventInfo, setEventInfo] = useState<{ name: string; ticketPricePaise: number; maxTickets: number } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminDashboard()
      .then((r) => {
        setStats(r.stats);
        setEventInfo(r.event);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !stats || !eventInfo) {
    return (
      <div className="flex justify-center py-32 text-[var(--color-kerala-green)]">
        <Spinner size={28} />
      </div>
    );
  }

  const remaining = Math.max(0, eventInfo.maxTickets - stats.ticketsIssued);

  const cards = [
    { label: "Total registrations", value: stats.totalRegistrations },
    { label: "Payment under review", value: stats.paymentUnderReview },
    { label: "Payment verified", value: stats.paymentVerified },
    { label: "Payment rejected", value: stats.paymentRejected },
    { label: "Tickets issued", value: stats.ticketsIssued },
    { label: "Checked in", value: stats.checkedIn },
    { label: "Remaining capacity", value: remaining },
    { label: "Gross verified collection", value: formatPaise(stats.grossVerifiedCollectionPaise) },
  ];

  return (
    <div className="p-8 max-w-6xl">
      <h1 className="font-display text-3xl text-[var(--color-kerala-green)] mb-1">Dashboard</h1>
      <p className="text-black/50 mb-8">{eventInfo.name} · Entry {formatPaise(eventInfo.ticketPricePaise)}</p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-black/10 bg-white p-5">
            <p className="text-xs text-black/45 mb-2">{c.label}</p>
            <p className="font-display text-2xl text-[var(--color-kerala-green)]">{c.value}</p>
          </div>
        ))}
      </div>

      <h2 className="font-display text-xl text-[var(--color-kerala-green)] mb-4">Recent check-ins</h2>
      <div className="rounded-2xl border border-black/10 bg-white overflow-hidden">
        {stats.recentCheckIns.length === 0 && <p className="p-5 text-sm text-black/45">No check-ins yet.</p>}
        {stats.recentCheckIns.map((c, i) => (
          <div key={i} className="flex justify-between px-5 py-3 text-sm border-b border-black/5 last:border-0">
            <span>{c.gateName}</span>
            <span className="text-black/45">{new Date(c.scannedAt).toLocaleTimeString()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
