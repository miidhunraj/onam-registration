import { reportCsvUrl } from "../../services/adminApi";

const REPORTS: { key: "registrations" | "payments" | "tickets" | "checkins"; label: string; description: string }[] = [
  { key: "registrations", label: "Registration report", description: "All registrations with attendee details." },
  { key: "payments", label: "Payment report", description: "All submitted payments and their verification status." },
  { key: "tickets", label: "Ticket report", description: "All issued tickets with amounts and check-in status." },
  { key: "checkins", label: "Check-in report", description: "Every scan event across all gates." },
];

export default function AdminReportsPage() {
  return (
    <div className="p-8 max-w-3xl">
      <h1 className="font-display text-3xl text-[var(--color-kerala-green)] mb-1">Reports</h1>
      <p className="text-black/50 mb-8">Export data as CSV, generated server-side.</p>

      <div className="space-y-3">
        {REPORTS.map((r) => (
          <div key={r.key} className="flex items-center justify-between rounded-2xl border border-black/10 bg-white p-5">
            <div>
              <p className="font-medium">{r.label}</p>
              <p className="text-sm text-black/50">{r.description}</p>
            </div>
            <a
              href={reportCsvUrl(r.key)}
              className="rounded-full border border-[var(--color-kerala-green)] text-[var(--color-kerala-green)] px-4 py-2 text-sm font-medium hover:bg-[var(--color-kerala-green)]/5"
            >
              Download CSV
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
