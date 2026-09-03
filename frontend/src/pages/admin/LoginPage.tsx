import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { ApiError } from "../../api/client";
import { Field, inputClass, Spinner } from "../../components/ui";

export default function LoginPage() {
  const { login, admin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (admin) {
    navigate(admin.role === "SUPER_ADMIN" ? "/super-admin" : "/admin", { replace: true });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(email, password);
      // Redirect happens on next render once `admin` is set.
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to sign in right now.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-paper)] px-5">
      <div className="w-full max-w-sm">
        <h1 className="font-display text-3xl text-[var(--color-kerala-green)] mb-1 text-center">Staff sign in</h1>
        <p className="text-sm text-black/50 text-center mb-8">Onam 2026 admin portal</p>
        <form onSubmit={handleSubmit} className="space-y-5 bg-white border border-black/10 rounded-2xl p-7">
          <Field label="Email" htmlFor="email">
            <input
              id="email"
              type="email"
              className={inputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
            />
          </Field>
          <Field label="Password" htmlFor="password">
            <input
              id="password"
              type="password"
              className={inputClass}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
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
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[var(--color-kerala-green)] text-white px-6 py-3 text-sm font-medium hover:bg-[var(--color-leaf)] disabled:opacity-60"
          >
            {submitting && <Spinner size={16} />}
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
