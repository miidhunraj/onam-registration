import { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { registerAttendee } from "../../services/registrationApi";
import { fetchCurrentEvent } from "../../services/eventApi";
import { PublicEvent, formatPaise } from "../../types";
import { ApiError } from "../../api/client";
import { Field, inputClass, Spinner } from "../../components/ui";

interface FormState {
  fullName: string;
  collegeId: string;
  department: string;
  year: string;
  phone: string;
  email: string;
}

const emptyForm: FormState = { fullName: "", collegeId: "", department: "", year: "", phone: "", email: "" };

function validate(form: FormState): Partial<Record<keyof FormState, string>> {
  const errors: Partial<Record<keyof FormState, string>> = {};
  if (form.fullName.trim().length < 2) errors.fullName = "Enter your full name.";
  if (!form.collegeId.trim()) errors.collegeId = "Enter your college ID.";
  if (!form.department.trim()) errors.department = "Enter your department.";
  if (!form.year.trim()) errors.year = "Enter your year or semester.";
  if (!/^[0-9+\-\s]{7,15}$/.test(form.phone.trim())) errors.phone = "Enter a valid phone number.";
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errors.email = "Enter a valid email address.";
  return errors;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const [event, setEvent] = useState<PublicEvent | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    fetchCurrentEvent()
      .then((r) => setEvent(r.event))
      .catch(() => {});
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const validationErrors = validate(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    setServerError(null);
    try {
      const result = await registerAttendee(form);
      navigate("/payment", {
        state: {
          registrationNumber: result.registrationNumber,
          statusToken: result.statusToken,
        },
      });
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : "Registration could not be submitted. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function update<K extends keyof FormState>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  return (
    <div className="mx-auto max-w-xl px-5 sm:px-8 py-16">
      <h1 className="font-display text-4xl text-[var(--color-kerala-green)] mb-2">Register</h1>
      <p className="text-black/60 mb-8">
        {event ? `Entry is ${formatPaise(event.ticketPricePaise, event.currency)} per person.` : "Loading current price…"}
      </p>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <Field label="Full name" htmlFor="fullName" error={errors.fullName}>
          <input
            id="fullName"
            className={inputClass}
            value={form.fullName}
            onChange={(e) => update("fullName", e.target.value)}
            autoComplete="name"
          />
        </Field>
        <Field label="College ID" htmlFor="collegeId" error={errors.collegeId}>
          <input
            id="collegeId"
            className={inputClass}
            value={form.collegeId}
            onChange={(e) => update("collegeId", e.target.value)}
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Department" htmlFor="department" error={errors.department}>
            <input
              id="department"
              className={inputClass}
              value={form.department}
              onChange={(e) => update("department", e.target.value)}
            />
          </Field>
          <Field label="Year / Semester" htmlFor="year" error={errors.year}>
            <input
              id="year"
              className={inputClass}
              value={form.year}
              onChange={(e) => update("year", e.target.value)}
            />
          </Field>
        </div>
        <Field label="Phone number" htmlFor="phone" error={errors.phone}>
          <input
            id="phone"
            type="tel"
            className={inputClass}
            value={form.phone}
            onChange={(e) => update("phone", e.target.value)}
            autoComplete="tel"
          />
        </Field>
        <Field label="Email" htmlFor="email" error={errors.email}>
          <input
            id="email"
            type="email"
            className={inputClass}
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            autoComplete="email"
          />
        </Field>

        {serverError && (
          <p className="text-sm text-[var(--color-areca)] bg-[var(--color-areca)]/10 rounded-lg px-4 py-3" role="alert">
            {serverError}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[var(--color-kerala-green)] text-[var(--color-paper)] px-7 py-3.5 text-base font-medium hover:bg-[var(--color-leaf)] transition-colors disabled:opacity-60"
        >
          {submitting && <Spinner size={18} />}
          {submitting ? "Registering…" : "Continue to payment"}
        </button>
      </form>
    </div>
  );
}
