import { useEffect, useState } from "react";
import { fetchAdminPayments, approvePayment, rejectPayment, PaymentRow, paymentProofUrl } from "../../services/adminApi";
import { formatPaise } from "../../types";
import { ApiError } from "../../api/client";
import { Spinner, StatusBadge } from "../../components/ui";

const REJECTION_REASONS = [
  "Payment amount incorrect",
  "Payment reference not found",
  "Duplicate payment",
  "Payment not received",
  "Invalid payment proof",
];

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState(REJECTION_REASONS[0]);
  const [error, setError] = useState<string | null>(null);

  function load() {
    setLoading(true);
    fetchAdminPayments()
      .then((r) => setPayments(r.payments))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function handleApprove(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await approvePayment(id);
      load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not approve payment.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await rejectPayment(id, rejectReason);
      setRejectingId(null);
      load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not reject payment.");
    } finally {
      setBusyId(null);
    }
  }

  const pending = payments.filter((p) => p.status === "UNDER_REVIEW" || p.status === "SUBMITTED");
  const resolved = payments.filter((p) => p.status === "VERIFIED" || p.status === "REJECTED");

  if (loading) {
    return (
      <div className="flex justify-center py-32 text-[var(--color-kerala-green)]">
        <Spinner size={28} />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-5xl">
      <h1 className="font-display text-3xl text-[var(--color-kerala-green)] mb-1">Payments</h1>
      <p className="text-black/50 mb-8">Review and approve manually-verified external payments.</p>

      {error && <p className="mb-4 text-sm text-[var(--color-areca)] bg-[var(--color-areca)]/10 rounded-lg px-4 py-3">{error}</p>}

      <h2 className="text-sm font-medium text-black/60 mb-3">Awaiting review ({pending.length})</h2>
      <div className="space-y-3 mb-10">
        {pending.length === 0 && <p className="text-sm text-black/40">Nothing to review.</p>}
        {pending.map((p) => (
          <div key={p.paymentId} className="rounded-2xl border border-black/10 bg-white p-5">
            <div className="flex justify-between items-start mb-3">
              <div>
                <p className="font-medium">{p.attendeeName}</p>
                <p className="text-xs text-black/45">
                  {p.registrationNumber} · {p.collegeId} · {p.phone}
                </p>
              </div>
              <StatusBadge label={p.status.replace("_", " ")} tone="pending" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm mb-4">
              <div>
                <p className="text-black/40 text-xs">Expected</p>
                <p className="font-medium">{formatPaise(p.amountExpectedPaise)}</p>
              </div>
              <div>
                <p className="text-black/40 text-xs">Submitted</p>
                <p className="font-medium">{formatPaise(p.amountPaidPaise)}</p>
              </div>
              <div>
                <p className="text-black/40 text-xs">Reference</p>
                <p className="font-medium">{p.paymentReference}</p>
              </div>
              <div>
                <p className="text-black/40 text-xs">Date</p>
                <p className="font-medium">{p.paymentDate}</p>
              </div>
            </div>
            {p.proofReference && (
              <a
                href={paymentProofUrl(p.paymentId)}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-[var(--color-kerala-green)] underline mb-4 inline-block"
              >
                View payment proof
              </a>
            )}

            {rejectingId === p.paymentId ? (
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <select
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className="rounded-lg border border-black/15 px-3 py-2 text-sm"
                >
                  {REJECTION_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => handleReject(p.paymentId)}
                  disabled={busyId === p.paymentId}
                  className="rounded-full bg-[var(--color-areca)] text-white px-4 py-2 text-sm font-medium disabled:opacity-60"
                >
                  Confirm reject
                </button>
                <button onClick={() => setRejectingId(null)} className="text-sm text-black/50">
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex gap-3">
                <button
                  onClick={() => handleApprove(p.paymentId)}
                  disabled={busyId === p.paymentId}
                  className="rounded-full bg-[var(--color-leaf)] text-white px-5 py-2 text-sm font-medium disabled:opacity-60 inline-flex items-center gap-2"
                >
                  {busyId === p.paymentId && <Spinner size={14} />}
                  Approve payment
                </button>
                <button
                  onClick={() => setRejectingId(p.paymentId)}
                  className="rounded-full border border-[var(--color-areca)] text-[var(--color-areca)] px-5 py-2 text-sm font-medium"
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <h2 className="text-sm font-medium text-black/60 mb-3">Resolved ({resolved.length})</h2>
      <div className="rounded-2xl border border-black/10 bg-white overflow-hidden">
        {resolved.map((p) => (
          <div key={p.paymentId} className="flex justify-between items-center px-5 py-3 text-sm border-b border-black/5 last:border-0">
            <span>{p.attendeeName} · {p.registrationNumber}</span>
            <StatusBadge label={p.status} tone={p.status === "VERIFIED" ? "success" : "danger"} />
          </div>
        ))}
      </div>
    </div>
  );
}
