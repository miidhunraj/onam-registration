import { useEffect, useState } from "react";
import {
  fetchSuperAdminEvent,
  updateEvent,
  updateTicketPrice,
  updateMaxTickets,
  setRegistrationOpen,
  EventRecord,
} from "../../services/superAdminApi";
import { formatPaise } from "../../types";
import { Field, inputClass, Spinner } from "../../components/ui";
import { ApiError } from "../../api/client";

export default function SuperAdminEventPage() {
  const [event, setEvent] = useState<EventRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [priceInput, setPriceInput] = useState("");
  const [maxInput, setMaxInput] = useState("");

  function load() {
    setLoading(true);
    fetchSuperAdminEvent()
      .then((r) => {
        setEvent(r.event);
        setPriceInput(String(r.event.ticketPricePaise / 100));
        setMaxInput(String(r.event.maxTickets));
      })
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  async function saveDetails(form: FormData) {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await updateEvent({
        name: String(form.get("name")),
        description: String(form.get("description")),
        tagline: String(form.get("tagline")),
        venue: String(form.get("venue")),
        eventDate: String(form.get("eventDate")),
        startTime: String(form.get("startTime")),
        endTime: String(form.get("endTime")),
        collegeName: String(form.get("collegeName")),
        contactEmail: String(form.get("contactEmail")),
        contactPhone: String(form.get("contactPhone")),
      });
      setMessage("Event details saved.");
      load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save event details.");
    } finally {
      setSaving(false);
    }
  }

  async function savePrice() {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await updateTicketPrice(Math.round(Number(priceInput) * 100));
      setMessage("Ticket price updated. Existing approved tickets keep their original amount.");
      load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not update price.");
    } finally {
      setSaving(false);
    }
  }

  async function saveMax() {
    setSaving(true);
    setError(null);
    try {
      await updateMaxTickets(Number(maxInput));
      setMessage("Maximum capacity updated.");
      load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not update capacity.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleRegistration() {
    if (!event) return;
    setSaving(true);
    setError(null);
    try {
      await setRegistrationOpen(!event.registrationOpen);
      load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not change registration status.");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !event) {
    return (
      <div className="flex justify-center py-32 text-[var(--color-kerala-green)]">
        <Spinner size={28} />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="font-display text-3xl text-[var(--color-kerala-green)] mb-1">Event settings</h1>
      <p className="text-black/50 mb-8">Full system control, only visible to Super Admin.</p>

      {message && <p className="mb-4 text-sm text-[var(--color-leaf)] bg-[var(--color-leaf)]/10 rounded-lg px-4 py-3">{message}</p>}
      {error && <p className="mb-4 text-sm text-[var(--color-areca)] bg-[var(--color-areca)]/10 rounded-lg px-4 py-3">{error}</p>}

      <div className="rounded-2xl border border-black/10 bg-white p-6 mb-6">
        <h2 className="font-display text-xl text-[var(--color-kerala-green)] mb-4">Ticket price</h2>
        <p className="text-sm text-black/50 mb-4">
          Current: <span className="font-medium text-[var(--color-ink)]">{formatPaise(event.ticketPricePaise)}</span>. Changing
          this only affects new registrations, existing approved tickets keep their original amount.
        </p>
        <div className="flex items-center gap-3">
          <input
            type="number"
            className={`${inputClass} max-w-[160px]`}
            value={priceInput}
            onChange={(e) => setPriceInput(e.target.value)}
          />
          <button
            onClick={savePrice}
            disabled={saving}
            className="rounded-full bg-[var(--color-kerala-green)] text-white px-5 py-2.5 text-sm font-medium disabled:opacity-60"
          >
            Change price
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-black/10 bg-white p-6 mb-6">
        <h2 className="font-display text-xl text-[var(--color-kerala-green)] mb-4">Capacity and registration</h2>
        <div className="flex items-center gap-3 mb-4">
          <input
            type="number"
            className={`${inputClass} max-w-[160px]`}
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
          />
          <button
            onClick={saveMax}
            disabled={saving}
            className="rounded-full bg-[var(--color-kerala-green)] text-white px-5 py-2.5 text-sm font-medium disabled:opacity-60"
          >
            Update max tickets
          </button>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-[var(--color-paper-deep)] px-4 py-3">
          <span className="text-sm font-medium">
            Registration is currently {event.registrationOpen ? "open" : "closed"}
          </span>
          <button
            onClick={toggleRegistration}
            disabled={saving}
            className="rounded-full border border-[var(--color-kerala-green)] text-[var(--color-kerala-green)] px-4 py-1.5 text-sm font-medium"
          >
            {event.registrationOpen ? "Close registration" : "Open registration"}
          </button>
        </div>
      </div>

      <form
        className="rounded-2xl border border-black/10 bg-white p-6 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          saveDetails(new FormData(e.currentTarget));
        }}
      >
        <h2 className="font-display text-xl text-[var(--color-kerala-green)] mb-2">Event details</h2>
        <Field label="Event name" htmlFor="name">
          <input id="name" name="name" defaultValue={event.name} className={inputClass} />
        </Field>
        <Field label="Tagline" htmlFor="tagline">
          <input id="tagline" name="tagline" defaultValue={event.tagline} className={inputClass} />
        </Field>
        <Field label="Description" htmlFor="description">
          <textarea id="description" name="description" defaultValue={event.description} rows={3} className={inputClass} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Venue" htmlFor="venue">
            <input id="venue" name="venue" defaultValue={event.venue} className={inputClass} />
          </Field>
          <Field label="College name" htmlFor="collegeName">
            <input id="collegeName" name="collegeName" defaultValue={event.collegeName} className={inputClass} />
          </Field>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <Field label="Date" htmlFor="eventDate">
            <input id="eventDate" name="eventDate" type="date" defaultValue={event.eventDate} className={inputClass} />
          </Field>
          <Field label="Start time" htmlFor="startTime">
            <input id="startTime" name="startTime" type="time" defaultValue={event.startTime} className={inputClass} />
          </Field>
          <Field label="End time" htmlFor="endTime">
            <input id="endTime" name="endTime" type="time" defaultValue={event.endTime} className={inputClass} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Contact email" htmlFor="contactEmail">
            <input id="contactEmail" name="contactEmail" type="email" defaultValue={event.contactEmail} className={inputClass} />
          </Field>
          <Field label="Contact phone" htmlFor="contactPhone">
            <input id="contactPhone" name="contactPhone" defaultValue={event.contactPhone} className={inputClass} />
          </Field>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-[var(--color-kerala-green)] text-white px-6 py-2.5 text-sm font-medium disabled:opacity-60"
        >
          Save event details
        </button>
      </form>
    </div>
  );
}
