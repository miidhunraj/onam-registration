import { useEffect, useState } from "react";
import { fetchSettings, patchSettings } from "../../services/superAdminApi";
import { Field, inputClass, Spinner } from "../../components/ui";
import { ApiError } from "../../api/client";

const KEYS = {
  heroHeading: "website.hero.heading",
  heroSubheading: "website.hero.subheading",
  heroDescription: "website.hero.description",
  about: "website.about",
  footer: "website.footer",
  announcements: "website.announcements",
};

export default function SuperAdminWebsitePage() {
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
      await patchSettings(Object.fromEntries(Object.values(KEYS).map((k) => [k, values[k] ?? ""])));
      setMessage("Website content saved and is now live.");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save website content.");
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
      <h1 className="font-display text-3xl text-[var(--color-kerala-green)] mb-1">Website content</h1>
      <p className="text-black/50 mb-8">Changes go live on the public site immediately after saving, no code changes needed.</p>

      {message && <p className="mb-4 text-sm text-[var(--color-leaf)] bg-[var(--color-leaf)]/10 rounded-lg px-4 py-3">{message}</p>}
      {error && <p className="mb-4 text-sm text-[var(--color-areca)] bg-[var(--color-areca)]/10 rounded-lg px-4 py-3">{error}</p>}

      <div className="rounded-2xl border border-black/10 bg-white p-6 space-y-5">
        <Field label="Hero heading" htmlFor="heroHeading">
          <input
            id="heroHeading"
            className={inputClass}
            value={values[KEYS.heroHeading] ?? ""}
            onChange={(e) => setValues((v) => ({ ...v, [KEYS.heroHeading]: e.target.value }))}
          />
        </Field>
        <Field label="Hero subheading" htmlFor="heroSubheading">
          <input
            id="heroSubheading"
            className={inputClass}
            value={values[KEYS.heroSubheading] ?? ""}
            onChange={(e) => setValues((v) => ({ ...v, [KEYS.heroSubheading]: e.target.value }))}
          />
        </Field>
        <Field label="Hero description" htmlFor="heroDescription">
          <textarea
            id="heroDescription"
            rows={2}
            className={inputClass}
            value={values[KEYS.heroDescription] ?? ""}
            onChange={(e) => setValues((v) => ({ ...v, [KEYS.heroDescription]: e.target.value }))}
          />
        </Field>
        <Field label="About section" htmlFor="about">
          <textarea
            id="about"
            rows={4}
            className={inputClass}
            value={values[KEYS.about] ?? ""}
            onChange={(e) => setValues((v) => ({ ...v, [KEYS.about]: e.target.value }))}
          />
        </Field>
        <Field label="Announcements" htmlFor="announcements">
          <textarea
            id="announcements"
            rows={2}
            className={inputClass}
            value={values[KEYS.announcements] ?? ""}
            onChange={(e) => setValues((v) => ({ ...v, [KEYS.announcements]: e.target.value }))}
          />
        </Field>
        <Field label="Footer text" htmlFor="footer">
          <input
            id="footer"
            className={inputClass}
            value={values[KEYS.footer] ?? ""}
            onChange={(e) => setValues((v) => ({ ...v, [KEYS.footer]: e.target.value }))}
          />
        </Field>
        <button
          onClick={save}
          disabled={saving}
          className="rounded-full bg-[var(--color-kerala-green)] text-white px-6 py-2.5 text-sm font-medium disabled:opacity-60"
        >
          Save and publish
        </button>
      </div>
    </div>
  );
}
