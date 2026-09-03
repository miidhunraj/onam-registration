import { useEffect, useState } from "react";
import { fetchAdminCheckIns, CheckInRow } from "../../services/adminApi";
import { StatusBadge, Spinner } from "../../components/ui";

const TONE_MAP: Record<string, "pending" | "success" | "danger" | "neutral"> = {
  VALID: "success",
  ALREADY_USED: "pending",
  INVALID: "danger",
  CANCELLED: "danger",
  NOT_FOUND: "danger",
  WRONG_EVENT: "danger",
};

export default function AdminCheckInsPage() {
  const [rows, setRows] = useState<CheckInRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminCheckIns()
      .then((r) => setRows(r.checkins))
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
    <div className="p-8 max-w-5xl">
      <h1 className="font-display text-3xl text-[var(--color-kerala-green)] mb-1">Check-ins</h1>
      <p className="text-black/50 mb-6">{rows.length} scan events</p>

      <div className="rounded-2xl border border-black/10 bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-black/45 border-b border-black/10">
              <th className="px-5 py-3 font-medium">Gate</th>
              <th className="px-5 py-3 font-medium">Result</th>
              <th className="px-5 py-3 font-medium">Time</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.checkInId} className="border-b border-black/5 last:border-0">
                <td className="px-5 py-3">{c.gateName}</td>
                <td className="px-5 py-3">
                  <StatusBadge label={c.result.replace(/_/g, " ")} tone={TONE_MAP[c.result] ?? "neutral"} />
                </td>
                <td className="px-5 py-3 text-black/50">{new Date(c.scannedAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
