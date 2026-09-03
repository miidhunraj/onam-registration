import { Link, NavLink, Outlet } from "react-router-dom";
import { useEffect, useState } from "react";
import { fetchCurrentEvent } from "../services/eventApi";
import { PublicEvent } from "../types";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm font-medium transition-colors ${
    isActive ? "text-[var(--color-kerala-green)]" : "text-black/60 hover:text-[var(--color-kerala-green)]"
  }`;

export function PublicLayout() {
  const [event, setEvent] = useState<PublicEvent | null>(null);

  useEffect(() => {
    fetchCurrentEvent()
      .then((r) => setEvent(r.event))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-black/10 bg-[var(--color-paper)]/95 backdrop-blur sticky top-0 z-40">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="font-display text-xl font-semibold text-[var(--color-kerala-green)]">
            {event?.name ?? "Onam 2026"}
          </Link>
          <nav className="hidden sm:flex items-center gap-7">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/event" className={navLinkClass}>
              Event
            </NavLink>
            <NavLink to="/register" className={navLinkClass}>
              Register
            </NavLink>
            <NavLink to="/registration-status" className={navLinkClass}>
              My Status
            </NavLink>
          </nav>
          <Link
            to="/register"
            className="rounded-full bg-[var(--color-kerala-green)] text-[var(--color-paper)] px-4 py-2 text-sm font-medium hover:bg-[var(--color-leaf)] transition-colors"
          >
            Register
          </Link>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-black/10 mt-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-10 flex flex-col sm:flex-row justify-between gap-4 text-sm text-black/55">
          <p>
            {event?.collegeName ?? "College"} · {event?.name ?? "Onam 2026"}
          </p>
          <p>
            Questions? {event?.contactEmail && <a className="underline" href={`mailto:${event.contactEmail}`}>{event.contactEmail}</a>}
            {event?.contactPhone ? ` · ${event.contactPhone}` : ""}
          </p>
        </div>
      </footer>
    </div>
  );
}
