import { useEffect, useMemo, useState } from "react";
import { fetchAdminRegistrations, RegistrationRow } from "../../services/adminApi";
import { StatusBadge, Spinner } from "../../components/ui";

const TONE_MAP: Record<string, "pending" | "success" | "danger" | "neutral"> = {
  PAYMENT_PENDING: "pending",
  PAYMENT_UNDER_REVIEW: "pending",
  PAYMENT_VERIFIED: "success",
  APPROVED: "success",
  REJECTED: "danger",
  CANCELLED: "neutral",
};

export default function AdminRegistrationsPage() {
  const [rows, setRows] = useState<RegistrationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetchAdminRegistrations()
      .then((r) => setRows(r.registrations))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.registrationNumber.toLowerCase().includes(q) ||
        r.attendee?.fullName.toLowerCase().includes(q) ||
        r.attendee?.collegeId.toLowerCase().includes(q)
    );
  }, [rows, query]);

  if (loading) {
    return (
      <div className="flex justify-center py-32 text-[var(--color-kerala-green)]">
        <Spinner size={28} />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-6xl">
      <h1 className="font-display text-3xl text-[var(--color-kerala-green)] mb-1">Registrations</h1>
      <p className="text-black/50 mb-6">{rows.length} total</p>

      <input
        placeholder="Search by name, registration number, or college ID"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full max-w-md mb-6 rounded-lg border border-black/15 px-4 py-2.5 text-sm"
      />

      <div className="rounded-2xl border border-black/10 bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-black/45 border-b border-black/10">
              <th className="px-5 py-3 font-medium">Registration No.</th>
              <th className="px-5 py-3 font-medium">Name</th>
              <th className="px-5 py-3 font-medium">College ID</th>
              <th className="px-5 py-3 font-medium">Department</th>
              <th className="px-5 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.registrationId} className="border-b border-black/5 last:border-0">
                <td className="px-5 py-3 font-medium">{r.registrationNumber}</td>
                <td className="px-5 py-3">{r.attendee?.fullName}</td>
                <td className="px-5 py-3">{r.attendee?.collegeId}</td>
                <td className="px-5 py-3">{r.attendee?.department}</td>
                <td className="px-5 py-3">
                  <StatusBadge label={r.status.replace(/_/g, " ")} tone={TONE_MAP[r.status] ?? "neutral"} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
