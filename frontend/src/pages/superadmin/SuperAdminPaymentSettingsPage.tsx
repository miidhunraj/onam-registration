import { useEffect, useState } from "react";
import { fetchSettings, patchSettings } from "../../services/superAdminApi";
import { Field, inputClass, Spinner } from "../../components/ui";
import { ApiError } from "../../api/client";

const KEYS = {
  upiId: "payment.upiId",
  qrUrl: "payment.qrImageUrl",
  instructions: "payment.instructions",
  deadline: "payment.deadline",
  notes: "payment.notes",
};

export default function SuperAdminPaymentSettingsPage() {
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSettings()
      .then((r) => setValues(r.settings))
      .finally(() => setLoading(false));
  }, []);

  async function save() {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await patchSettings({
        [KEYS.upiId]: values[KEYS.upiId] ?? "",
        [KEYS.qrUrl]: values[KEYS.qrUrl] ?? "",
        [KEYS.instructions]: values[KEYS.instructions] ?? "",
        [KEYS.deadline]: values[KEYS.deadline] ?? "",
        [KEYS.notes]: values[KEYS.notes] ?? "",
      });
      setMessage("Payment settings saved.");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save payment settings.");
    } finally {
      setSaving(false);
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
    <div className="p-8 max-w-2xl">
      <h1 className="font-display text-3xl text-[var(--color-kerala-green)] mb-1">Payment settings</h1>
      <p className="text-black/50 mb-8">
        No payment gateway is used. These details are shown to students so they can pay externally via UPI.
      </p>

      {message && <p className="mb-4 text-sm text-[var(--color-leaf)] bg-[var(--color-leaf)]/10 rounded-lg px-4 py-3">{message}</p>}
      {error && <p className="mb-4 text-sm text-[var(--color-areca)] bg-[var(--color-areca)]/10 rounded-lg px-4 py-3">{error}</p>}

      <div className="rounded-2xl border border-black/10 bg-white p-6 space-y-5">
        <Field label="UPI ID" htmlFor="upi">
          <input
            id="upi"
            className={inputClass}
            value={values[KEYS.upiId] ?? ""}
            onChange={(e) => setValues((v) => ({ ...v, [KEYS.upiId]: e.target.value }))}
          />
        </Field>
        <Field label="Payment QR image URL" htmlFor="qr" hint="Upload an image elsewhere and paste its URL here.">
          <input
            id="qr"
            className={inputClass}
            value={values[KEYS.qrUrl] ?? ""}
            onChange={(e) => setValues((v) => ({ ...v, [KEYS.qrUrl]: e.target.value }))}
          />
        </Field>
        <Field label="Payment instructions" htmlFor="instructions">
          <textarea
            id="instructions"
            rows={3}
            className={inputClass}
            value={values[KEYS.instructions] ?? ""}
            onChange={(e) => setValues((v) => ({ ...v, [KEYS.instructions]: e.target.value }))}
          />
        </Field>
        <Field label="Payment deadline" htmlFor="deadline">
          <input
            id="deadline"
            type="date"
            className={inputClass}
            value={values[KEYS.deadline] ?? ""}
            onChange={(e) => setValues((v) => ({ ...v, [KEYS.deadline]: e.target.value }))}
          />
        </Field>
        <Field label="Payment notes" htmlFor="notes">
          <textarea
            id="notes"
            rows={2}
            className={inputClass}
            value={values[KEYS.notes] ?? ""}
            onChange={(e) => setValues((v) => ({ ...v, [KEYS.notes]: e.target.value }))}
          />
        </Field>
        <button
          onClick={save}
          disabled={saving}
          className="rounded-full bg-[var(--color-kerala-green)] text-white px-6 py-2.5 text-sm font-medium disabled:opacity-60"
        >
          Save payment settings
        </button>
      </div>
    </div>
  );
}
