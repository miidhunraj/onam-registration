import { FormEvent, useEffect, useState } from "react";
import { useLocation, Link } from "react-router-dom";
import { fetchCurrentEvent, fetchEventContent } from "../../services/eventApi";
import { submitPayment } from "../../services/paymentApi";
import { PublicEvent, EventContent, formatPaise } from "../../types";
import { ApiError } from "../../api/client";
import { Field, inputClass, Spinner } from "../../components/ui";

interface LocationState {
  registrationNumber?: string;
  statusToken?: string;
}

export default function PaymentPage() {
  const location = useLocation();
  const state = (location.state ?? {}) as LocationState;

  const [event, setEvent] = useState<PublicEvent | null>(null);
  const [content, setContent] = useState<EventContent | null>(null);
  const [registrationNumber, setRegistrationNumber] = useState(state.registrationNumber ?? "");
  const [paymentReference, setPaymentReference] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [proof, setProof] = useState<File | null>(null);
  const [copied, setCopied] = useState(false);
  const [statusCopied, setStatusCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const statusUrl = state.statusToken ? `${window.location.origin}/status/${encodeURIComponent(state.statusToken)}` : "";

  useEffect(() => {
    Promise.all([fetchCurrentEvent(), fetchEventContent()]).then(([e, c]) => {
      setEvent(e.event);
      setContent(c);
      if (!amountPaid && e.event) setAmountPaid(String(e.event.ticketPricePaise / 100));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const upiId = content?.settings["payment.upiId"] ?? "";
  const instructions = content?.settings["payment.instructions"] ?? "";
  const notes = content?.settings["payment.notes"] ?? "";

  function copyUpi() {
    navigator.clipboard.writeText(upiId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  async function copyStatusLink() {
    if (!statusUrl) return;
    try {
      await navigator.clipboard.writeText(statusUrl);
      setStatusCopied(true);
      setTimeout(() => setStatusCopied(false), 1800);
    } catch {}
  }

  async function shareStatusLink() {
    if (!statusUrl) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: "ONAM 2026 registration status", text: `Check your ONAM 2026 registration status: ${statusUrl}`, url: statusUrl });
        return;
      } catch {}
    }
    await copyStatusLink();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!registrationNumber.trim()) {
      setError("Enter your registration number.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await submitPayment({
        registrationNumber: registrationNumber.trim(),
        paymentReference: paymentReference.trim(),
        amountPaid: Number(amountPaid),
        paymentDate,
        proof,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to submit payment details right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-lg px-5 sm:px-8 py-24 text-center">
        <h1 className="font-display text-3xl text-[var(--color-kerala-green)] mb-4">Payment submitted</h1>
        <p className="text-black/65 mb-8">
          Your payment is now under review. We'll verify it and generate your entry pass shortly. Save your status
          link to check progress at any time.
        </p>
        {state.statusToken && (
          <div className="rounded-2xl border border-[var(--color-kerala-green)]/15 bg-white p-5 text-left">
            <p className="text-sm font-medium text-[var(--color-kerala-green)] mb-2">Your private status link</p>
            <p className="text-xs text-black/45 break-all mb-4">{statusUrl}</p>
            <div className="flex flex-wrap gap-2">
              <Link to={`/status/${state.statusToken}`} className="inline-flex items-center justify-center rounded-full bg-[var(--color-kerala-green)] text-[var(--color-paper)] px-5 py-2.5 text-sm font-medium">View my status</Link>
              <button type="button" onClick={copyStatusLink} className="rounded-full border border-black/15 px-5 py-2.5 text-sm font-medium">{statusCopied ? "Copied" : "Copy link"}</button>
              <button type="button" onClick={shareStatusLink} className="rounded-full border border-black/15 px-5 py-2.5 text-sm font-medium">Share link</button>
            </div>
            <p className="text-xs text-black/40 mt-3">Keep this link safe. You can share it with the event organizers if you lose it.</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-5 sm:px-8 py-16">
      <h1 className="font-display text-4xl text-[var(--color-kerala-green)] mb-2">Complete your payment</h1>
      {state.registrationNumber && (
        <p className="text-black/60 mb-8">
          Registration number: <span className="font-medium text-[var(--color-ink)]">{state.registrationNumber}</span>
          {" · "}Amount: <span className="font-medium text-[var(--color-ink)]">{event && formatPaise(event.ticketPricePaise, event.currency)}</span>
        </p>
      )}

      <div className="rounded-2xl border border-black/10 bg-white p-6 mb-8">
        <h2 className="font-display text-xl text-[var(--color-kerala-green)] mb-4">Pay externally via UPI</h2>
        <div className="flex items-center justify-between rounded-lg bg-[var(--color-paper-deep)] px-4 py-3 mb-4">
          <span className="font-medium">{upiId || "UPI ID not configured"}</span>
          <button
            type="button"
            onClick={copyUpi}
            className="text-sm font-medium text-[var(--color-kerala-green)] underline underline-offset-4"
          >
            {copied ? "Copied" : "Copy UPI ID"}
          </button>
        </div>
        {instructions && <p className="text-sm text-black/65 mb-2">{instructions}</p>}
        {notes && <p className="text-xs text-black/45">{notes}</p>}
        <p className="text-xs text-black/45 mt-4">
          Pay using Google Pay, PhonePe, Paytm, or any UPI app, then submit your reference number below. This website
          does not process payments directly.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <Field label="Registration number" htmlFor="regNumber">
          <input
            id="regNumber"
            className={inputClass}
            value={registrationNumber}
            onChange={(e) => setRegistrationNumber(e.target.value)}
          />
        </Field>
        <Field label="Payment reference / UTR" htmlFor="ref" hint="Found in your payment app after completing the transfer.">
          <input
            id="ref"
            className={inputClass}
            value={paymentReference}
            onChange={(e) => setPaymentReference(e.target.value)}
            required
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Amount paid (₹)" htmlFor="amount">
            <input
              id="amount"
              type="number"
              min="1"
              className={inputClass}
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
              required
            />
          </Field>
          <Field label="Payment date" htmlFor="date">
            <input
              id="date"
              type="date"
              className={inputClass}
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              required
            />
          </Field>
        </div>
        <Field label="Payment screenshot (optional)" htmlFor="proof">
          <input
            id="proof"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => setProof(e.target.files?.[0] ?? null)}
            className="text-sm"
          />
        </Field>

        {error && (
          <p className="text-sm text-[var(--color-areca)] bg-[var(--color-areca)]/10 rounded-lg px-4 py-3" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[var(--color-kerala-green)] text-[var(--color-paper)] px-7 py-3.5 text-base font-medium hover:bg-[var(--color-leaf)] disabled:opacity-60"
        >
          {submitting && <Spinner size={18} />}
          {submitting ? "Submitting…" : "Submit payment details"}
        </button>
      </form>
    </div>
  );
}
