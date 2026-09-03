import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchCurrentEvent, fetchEventContent } from "../../services/eventApi";
import { PublicEvent, RegistrationStatusView, EventContent, formatPaise } from "../../types";
import { PookalamMotif } from "../../components/PookalamMotif";
import { Spinner } from "../../components/ui";

export default function HomePage() {
  const [event, setEvent] = useState<PublicEvent | null>(null);
  const [status, setStatus] = useState<RegistrationStatusView>("OPEN");
  const [content, setContent] = useState<EventContent | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchCurrentEvent(), fetchEventContent()])
      .then(([evtRes, contentRes]) => {
        setEvent(evtRes.event);
        setStatus(evtRes.registrationStatus);
        setContent(contentRes);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-32 text-[var(--color-kerala-green)]">
        <Spinner size={32} />
      </div>
    );
  }

  const eventDate = event ? new Date(event.eventDate) : null;

  return (
    <div>
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-5 sm:px-8 pt-16 sm:pt-24 pb-16 grid sm:grid-cols-[1.1fr_0.9fr] gap-12 items-center">
        <div>
          <p className="text-[var(--color-areca)] font-medium mb-3">
            {eventDate?.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })} · {event?.venue}
          </p>
          <h1 className="font-display text-5xl sm:text-6xl leading-[1.05] text-[var(--color-kerala-green)] font-semibold">
            {event?.name ?? "Onam 2026"}
          </h1>
          <p className="mt-5 text-lg text-black/70 max-w-md">
            {event?.tagline ?? "A grand harvest celebration"} — games, a traditional Sadya, music and dance, all in one unforgettable day.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            {status === "OPEN" && (
              <Link
                to="/register"
                className="inline-flex items-center justify-center rounded-full bg-[var(--color-kerala-green)] text-[var(--color-paper)] px-7 py-3.5 text-base font-medium hover:bg-[var(--color-leaf)] transition-colors"
              >
                Register now
              </Link>
            )}
            {status !== "OPEN" && (
              <span className="text-sm font-medium text-[var(--color-areca)]">
                {status === "SOLD_OUT" ? "Tickets are sold out" : "Registration is currently closed"}
              </span>
            )}
            <Link
              to="/event"
              className="text-sm font-medium text-[var(--color-kerala-green)] underline underline-offset-4"
            >
              View event details
            </Link>
          </div>

          <div className="mt-10 flex items-center gap-8">
            <div>
              <p className="text-xs uppercase tracking-wide text-black/45">Entry</p>
              <p className="font-display text-2xl text-[var(--color-kerala-green)]">
                {event ? formatPaise(event.ticketPricePaise, event.currency) : "—"}
              </p>
            </div>
            <div className="h-10 w-px bg-black/10" />
            <div>
              <p className="text-xs uppercase tracking-wide text-black/45">Venue</p>
              <p className="font-display text-2xl text-[var(--color-kerala-green)]">{event?.venue ?? "—"}</p>
            </div>
          </div>
        </div>

        <div className="flex justify-center">
          <PookalamMotif size={360} className="drop-shadow-sm" />
        </div>
      </section>

      {/* Highlights */}
      {content && content.highlights.length > 0 && (
        <section className="border-y border-black/10 bg-[var(--color-paper-deep)]/60">
          <div className="mx-auto max-w-6xl px-5 sm:px-8 py-16">
            <h2 className="font-display text-3xl text-[var(--color-kerala-green)] mb-8">What's happening</h2>
            <div className="grid sm:grid-cols-3 gap-8">
              {content.highlights.map((h) => (
                <div key={h.highlightId}>
                  <h3 className="font-display text-xl text-[var(--color-areca)] mb-2">{h.title}</h3>
                  <p className="text-black/70 text-sm leading-relaxed">{h.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* About */}
      <section className="mx-auto max-w-3xl px-5 sm:px-8 py-20">
        <h2 className="font-display text-3xl text-[var(--color-kerala-green)] mb-4">About the celebration</h2>
        <p className="text-black/70 leading-relaxed">
          {content?.settings["website.about"] ?? event?.description}
        </p>
      </section>
    </div>
  );
}
