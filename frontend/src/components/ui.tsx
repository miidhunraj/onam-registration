export function StatusBadge({ label, tone }: { label: string; tone: "pending" | "success" | "danger" | "neutral" }) {
  const tones: Record<string, string> = {
    pending: "bg-[var(--color-gold)]/15 text-[var(--color-gold)]",
    success: "bg-[var(--color-leaf)]/15 text-[var(--color-leaf)]",
    danger: "bg-[var(--color-areca)]/15 text-[var(--color-areca)]",
    neutral: "bg-black/5 text-black/60",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${tones[tone]}`}>
      {label}
    </span>
  );
}

export function Field({
  label,
  htmlFor,
  error,
  children,
  hint,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-[var(--color-ink)]">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-black/50">{hint}</p>}
      {error && (
        <p className="text-xs text-[var(--color-areca)]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export const inputClass =
  "w-full rounded-lg border border-black/15 bg-white px-4 py-2.5 text-[var(--color-ink)] placeholder:text-black/35 focus:border-[var(--color-kerala-green)] focus:outline-none focus:ring-2 focus:ring-[var(--color-kerala-green)]/20";

export function Spinner({ size = 20 }: { size?: number }) {
  return (
    <svg
      className="animate-spin"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
