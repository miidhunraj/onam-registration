import { useEffect, useState } from "react";
import { fetchCurrentEvent, fetchEventContent } from "../../services/eventApi";
import { PublicEvent, EventContent } from "../../types";
import { Spinner } from "../../components/ui";

export default function EventPage() {
  const [event, setEvent] = useState<PublicEvent | null>(null);
  const [content, setContent] = useState<EventContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchCurrentEvent(), fetchEventContent()])
      .then(([e, c]) => {
        setEvent(e.event);
        setContent(c);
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

  return (
    <div className="mx-auto max-w-3xl px-5 sm:px-8 py-16">
      <h1 className="font-display text-4xl text-[var(--color-kerala-green)] mb-3">{event?.name}</h1>
      <p className="text-black/70 leading-relaxed mb-10">{event?.description}</p>

      <dl className="grid grid-cols-2 gap-6 mb-16 text-sm">
        <div>
          <dt className="text-black/45 mb-1">Date</dt>
          <dd className="font-medium">
            {event && new Date(event.eventDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
          </dd>
        </div>
        <div>
          <dt className="text-black/45 mb-1">Time</dt>
          <dd className="font-medium">
            {event?.startTime} - {event?.endTime}
          </dd>
        </div>
        <div>
          <dt className="text-black/45 mb-1">Venue</dt>
          <dd className="font-medium">{event?.venue}</dd>
        </div>
        <div>
          <dt className="text-black/45 mb-1">Contact</dt>
          <dd className="font-medium">{event?.contactPhone}</dd>
        </div>
      </dl>

      {content && content.schedule.length > 0 && (
        <section className="mb-16">
          <h2 className="font-display text-2xl text-[var(--color-kerala-green)] mb-6">Schedule</h2>
          <ol className="space-y-5 border-l border-black/10 pl-6">
            {content.schedule.map((s) => (
              <li key={s.scheduleId} className="relative">
                <span className="absolute -left-[29px] top-1.5 h-2 w-2 rounded-full bg-[var(--color-gold)]" />
                <p className="text-sm text-[var(--color-areca)] font-medium">{s.time}</p>
                <p className="font-display text-lg text-[var(--color-ink)]">{s.title}</p>
                <p className="text-sm text-black/60">{s.description}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {content && content.rules.length > 0 && (
        <section className="mb-16">
          <h2 className="font-display text-2xl text-[var(--color-kerala-green)] mb-6">Entry rules</h2>
          <ul className="space-y-3">
            {content.rules.map((r) => (
              <li key={r.ruleId} className="text-sm">
                <span className="font-medium text-[var(--color-ink)]">{r.title}.</span>{" "}
                <span className="text-black/65">{r.content}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {content && content.faq.length > 0 && (
        <section>
          <h2 className="font-display text-2xl text-[var(--color-kerala-green)] mb-6">Frequently asked questions</h2>
          <div className="divide-y divide-black/10 border-y border-black/10">
            {content.faq.map((f) => {
              const open = openFaq === f.faqId;
              return (
                <div key={f.faqId}>
                  <button
                    className="w-full flex justify-between items-center py-4 text-left"
                    aria-expanded={open}
                    onClick={() => setOpenFaq(open ? null : f.faqId)}
                  >
                    <span className="font-medium">{f.question}</span>
                    <span className="text-black/40 text-xl leading-none">{open ? "-" : "+"}</span>
                  </button>
                  {open && <p className="pb-4 text-sm text-black/65">{f.answer}</p>}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
