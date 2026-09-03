import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { fetchTicket } from "../../services/ticketApi";
import { TicketView, formatPaise } from "../../types";
import { Spinner } from "../../components/ui";

export default function TicketPage() {
  const { ticketId } = useParams();
  const [ticket, setTicket] = useState<TicketView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ticketId) return;
    fetchTicket(ticketId)
      .then(setTicket)
      .catch(() => setError("This ticket could not be found."))
      .finally(() => setLoading(false));
  }, [ticketId]);

  if (loading) {
    return (
      <div className="flex justify-center py-32 text-[var(--color-kerala-green)]">
        <Spinner size={32} />
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="mx-auto max-w-md px-5 sm:px-8 py-24 text-center">
        <h1 className="font-display text-2xl text-[var(--color-areca)] mb-3">Ticket not found</h1>
        <p className="text-black/60">{error}</p>
      </div>
    );
  }

  const statusTone =
    ticket.status === "CHECKED_IN" ? "checked-in" : ticket.status === "CANCELLED" ? "cancelled" : "active";

  return (
    <div className="mx-auto max-w-md px-5 sm:px-8 py-12">
      <div
        ref={printRef}
        className="rounded-3xl overflow-hidden border border-black/10 bg-white shadow-lg print:shadow-none"
      >
        <div className="bg-[var(--color-kerala-green)] text-[var(--color-paper)] px-7 pt-7 pb-10 relative overflow-hidden">
          <svg
            className="absolute -right-8 -top-8 opacity-15"
            width="160"
            height="160"
            viewBox="0 0 100 100"
            aria-hidden="true"
          >
            <circle cx="50" cy="50" r="48" fill="none" stroke="var(--color-gold-light)" strokeWidth="2" />
            <circle cx="50" cy="50" r="34" fill="none" stroke="var(--color-gold-light)" strokeWidth="2" />
          </svg>
          <p className="text-xs tracking-wide text-[var(--color-paper)]/70">Official entry pass</p>
          <h1 className="font-display text-2xl mt-1">{ticket.event?.name ?? "Onam 2026"}</h1>
          <p className="text-sm text-[var(--color-paper)]/80 mt-1">{ticket.event?.collegeName}</p>
        </div>

        <div className="px-7 -mt-6 pb-2">
          <div className="bg-white rounded-2xl shadow-md border border-black/5 p-5 flex flex-col items-center">
            {ticket.qrDataUrl ? (
              <img src={ticket.qrDataUrl} alt="Entry QR code" className="w-56 h-56" />
            ) : (
              <div className="w-56 h-56 flex items-center justify-center text-sm text-black/40">
                QR unavailable
              </div>
            )}
            <p className="mt-3 text-xs text-black/45 tracking-wide">Scan at authorized entrance</p>
          </div>
        </div>

        <div className="px-7 py-6 space-y-4">
          <StatusStrip status={ticket.status} tone={statusTone} />

          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <Detail label="Name" value={ticket.attendeeName} />
            <Detail label="Ticket no." value={ticket.ticketNumber} />
            <Detail label="College ID" value={ticket.collegeId} />
            <Detail label="Department" value={ticket.department} />
            <Detail label="Year" value={ticket.year} />
            <Detail label="Amount paid" value={formatPaise(ticket.amountPaidPaise)} />
            <Detail label="Venue" value={ticket.event?.venue ?? "—"} />
            <Detail
              label="Date"
              value={
                ticket.event
                  ? new Date(ticket.event.eventDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
                  : "—"
              }
            />
          </dl>
        </div>
      </div>

      <div className="mt-6 flex gap-3 print:hidden">
        <button
          onClick={() => window.print()}
          className="flex-1 rounded-full border border-[var(--color-kerala-green)] text-[var(--color-kerala-green)] px-5 py-2.5 text-sm font-medium hover:bg-[var(--color-kerala-green)]/5"
        >
          Print
        </button>
        <a
          href={ticket.qrDataUrl ?? "#"}
          download={`${ticket.ticketNumber}-qr.png`}
          className="flex-1 text-center rounded-full bg-[var(--color-kerala-green)] text-[var(--color-paper)] px-5 py-2.5 text-sm font-medium hover:bg-[var(--color-leaf)]"
        >
          Download QR
        </a>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-black/40 text-xs">{label}</dt>
      <dd className="font-medium text-[var(--color-ink)]">{value || "—"}</dd>
    </div>
  );
}

function StatusStrip({ status, tone }: { status: string; tone: "active" | "checked-in" | "cancelled" }) {
  const styles: Record<string, string> = {
    active: "bg-[var(--color-leaf)]/10 text-[var(--color-leaf)]",
    "checked-in": "bg-[var(--color-gold)]/15 text-[var(--color-gold)]",
    cancelled: "bg-[var(--color-areca)]/10 text-[var(--color-areca)]",
  };
  const labels: Record<string, string> = {
    ISSUED: "Ready for entry",
    CHECKED_IN: "Checked in",
    CANCELLED: "Cancelled",
    REFUNDED: "Refunded",
    EXPIRED: "Expired",
  };
  return (
    <div className={`rounded-lg px-4 py-2 text-sm font-medium text-center ${styles[tone]}`}>
      {labels[status] ?? status}
    </div>
  );
}
