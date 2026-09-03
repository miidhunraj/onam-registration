import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Field, inputClass } from "../../components/ui";

export default function FindStatusPage() {
  const navigate = useNavigate();
  const [token, setToken] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (token.trim()) navigate(`/status/${token.trim()}`);
  }

  return (
    <div className="mx-auto max-w-md px-5 sm:px-8 py-24">
      <h1 className="font-display text-3xl text-[var(--color-kerala-green)] mb-3">Check your status</h1>
      <p className="text-black/60 mb-8 text-sm">
        Paste the secure status link or token you received after registering.
      </p>
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field label="Status link or token" htmlFor="token">
          <input
            id="token"
            className={inputClass}
            value={token}
            onChange={(e) => {
              const v = e.target.value;
              const match = v.match(/status\/([^/?#]+)/);
              setToken(match ? match[1] : v);
            }}
            placeholder="e.g. BmVe6-Ao92QFNgAyu_NSNgJUaoUDi-67"
          />
        </Field>
        <button
          type="submit"
          className="w-full rounded-full bg-[var(--color-kerala-green)] text-[var(--color-paper)] px-7 py-3.5 text-base font-medium hover:bg-[var(--color-leaf)]"
        >
          View status
        </button>
      </form>
    </div>
  );
}
