import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { fetchStatus } from "../../services/ticketApi";
import { StatusView, StatusPageState } from "../../types";
import { Spinner } from "../../components/ui";

const STEPS: { key: StatusPageState; label: string }[] = [
  { key: "REGISTRATION_RECEIVED", label: "Registration received" },
  { key: "PAYMENT_SUBMITTED", label: "Payment submitted" },
  { key: "PAYMENT_UNDER_REVIEW", label: "Payment under review" },
  { key: "PAYMENT_APPROVED", label: "Payment approved" },
  { key: "TICKET_READY", label: "Ticket generated" },
];

const stepOrder: StatusPageState[] = [
  "REGISTRATION_RECEIVED",
  "PAYMENT_PENDING",
  "PAYMENT_SUBMITTED",
  "PAYMENT_UNDER_REVIEW",
  "PAYMENT_APPROVED",
  "TICKET_READY",
];

export default function StatusPage() {
  const { secureToken } = useParams();
  const [status, setStatus] = useState<StatusView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);

  useEffect(() => {
    if (!secureToken) return;
    fetchStatus(secureToken)
      .then(setStatus)
      .catch(() => setError("We couldn't find that status link. Double check the link and try again."))
      .finally(() => setLoading(false));
  }, [secureToken]);

  if (loading) {
    return (
      <div className="flex justify-center py-32 text-[var(--color-kerala-green)]">
        <Spinner size={32} />
      </div>
    );
  }

  if (error || !status) {
    return (
      <div className="mx-auto max-w-md px-5 sm:px-8 py-24 text-center">
        <h1 className="font-display text-2xl text-[var(--color-areca)] mb-3">Status not found</h1>
        <p className="text-black/60">{error}</p>
      </div>
    );
  }

  if (status.state === "REJECTED") {
    return (
      <div className="mx-auto max-w-md px-5 sm:px-8 py-24 text-center">
        <h1 className="font-display text-2xl text-[var(--color-areca)] mb-3">Payment rejected</h1>
        <p className="text-black/60 mb-2">
          {status.rejectionReason || "Your payment could not be verified."}
        </p>
        <p className="text-sm text-black/45">Please contact the event organizers for help.</p>
      </div>
    );
  }

  if (status.state === "CANCELLED") {
    return (
      <div className="mx-auto max-w-md px-5 sm:px-8 py-24 text-center">
        <h1 className="font-display text-2xl text-[var(--color-areca)] mb-3">Registration cancelled</h1>
        <p className="text-black/60">This registration is no longer active.</p>
      </div>
    );
  }

  const currentIdx = stepOrder.indexOf(status.state);
  const statusUrl = window.location.href;

  async function copyStatusLink() {
    try {
      await navigator.clipboard.writeText(statusUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  }

  async function shareStatusLink() {
    if (navigator.share) {
      try {
        await navigator.share({ title: "ONAM 2026 registration status", text: `Check your ONAM 2026 registration status: ${statusUrl}`, url: statusUrl });
        setShared(true);
        setTimeout(() => setShared(false), 1800);
        return;
      } catch {}
    }
    await copyStatusLink();
  }

  return (
    <div className="mx-auto max-w-lg px-5 sm:px-8 py-16">
      <p className="text-sm text-black/45 mb-1">Registration number</p>
      <h1 className="font-display text-3xl text-[var(--color-kerala-green)] mb-10">{status.registrationNumber}</h1>

      <div className="rounded-2xl border border-[var(--color-kerala-green)]/15 bg-white p-5 mb-8">
        <p className="text-sm font-medium text-[var(--color-kerala-green)] mb-2">Your private status link</p>
        <p className="text-xs text-black/45 break-all mb-4">{statusUrl}</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={copyStatusLink}
            className="rounded-full bg-[var(--color-kerala-green)] text-[var(--color-paper)] px-5 py-2.5 text-sm font-medium"
          >
            {copied ? "Copied" : "Copy link"}
          </button>
          <button type="button" onClick={shareStatusLink} className="rounded-full border border-black/15 px-5 py-2.5 text-sm font-medium">
            {shared ? "Shared" : "Share link"}
          </button>
          <a href={statusUrl} target="_blank" rel="noreferrer" className="rounded-full border border-black/15 px-5 py-2.5 text-sm font-medium">
            Open in new tab
          </a>
        </div>
        <p className="text-xs text-black/40 mt-3">Keep this link safe. You do not need an account to check your status.</p>
      </div>

      <ol className="space-y-0 mb-10">
        {STEPS.map((step) => {
          const stepIdx = stepOrder.indexOf(step.key);
          const done = currentIdx >= stepIdx;
          return (
            <li key={step.key} className="flex items-start gap-3 pb-6 relative">
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  done ? "bg-[var(--color-leaf)] text-white" : "bg-black/10 text-black/40"
                }`}
              >
                {done ? "✓" : ""}
              </span>
              <span className={`text-sm ${done ? "text-[var(--color-ink)] font-medium" : "text-black/40"}`}>
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>

      {status.state === "TICKET_READY" && status.ticketId && (
        <div className="rounded-2xl bg-[var(--color-kerala-green)] text-[var(--color-paper)] p-8 text-center">
          <h2 className="font-display text-2xl mb-2">Your entry pass is ready</h2>
          <p className="text-sm text-[var(--color-paper)]/80 mb-6">Show this at the gate for scanning.</p>
          <Link
            to={`/ticket/${status.ticketId}`}
            className="inline-flex items-center justify-center rounded-full bg-[var(--color-paper)] text-[var(--color-kerala-green)] px-7 py-3 text-sm font-medium"
          >
            View ticket
          </Link>
        </div>
      )}

      {status.state !== "TICKET_READY" && (
        <p className="text-sm text-black/55">
          We'll update this page automatically as your registration progresses. Bookmark this link — you can return
          anytime to check.
        </p>
      )}
    </div>
  );
}
