import { useEffect, useState } from "react";
import { fetchScanners, createScannerAccount, updateScannerAccount, ScannerAccount } from "../../services/superAdminApi";
import { Field, inputClass, Spinner, StatusBadge } from "../../components/ui";
import { ApiError } from "../../api/client";

export default function SuperAdminScannersPage() {
  const [scanners, setScanners] = useState<ScannerAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [gateName, setGateName] = useState("");
  const [deviceId, setDeviceId] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function load() {
    setLoading(true);
    fetchScanners()
      .then((r) => setScanners(r.scanners))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  async function handleCreate() {
    setCreating(true);
    setError(null);
    try {
      await createScannerAccount({ name, gateName, deviceIdentifier: deviceId || `device-${Date.now()}` });
      setName("");
      setGateName("");
      setDeviceId("");
      load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not create scanner.");
    } finally {
      setCreating(false);
    }
  }

  async function toggleActive(s: ScannerAccount) {
    await updateScannerAccount(s.scannerId, { active: !s.active });
    load();
  }

  if (loading) {
    return (
      <div className="flex justify-center py-32 text-[var(--color-kerala-green)]">
        <Spinner size={28} />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="font-display text-3xl text-[var(--color-kerala-green)] mb-1">Scanners</h1>
      <p className="text-black/50 mb-8">Manage entry gates and scanner devices for event day.</p>

      {error && <p className="mb-4 text-sm text-[var(--color-areca)] bg-[var(--color-areca)]/10 rounded-lg px-4 py-3">{error}</p>}

      <div className="rounded-2xl border border-black/10 bg-white p-6 mb-8">
        <h2 className="font-display text-xl text-[var(--color-kerala-green)] mb-4">Add scanner</h2>
        <div className="grid sm:grid-cols-3 gap-4 mb-4">
          <Field label="Name" htmlFor="scName">
            <input id="scName" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Scanner 2" />
          </Field>
          <Field label="Gate name" htmlFor="scGate">
            <input id="scGate" className={inputClass} value={gateName} onChange={(e) => setGateName(e.target.value)} placeholder="Gate 2" />
          </Field>
          <Field label="Device identifier" htmlFor="scDevice">
            <input id="scDevice" className={inputClass} value={deviceId} onChange={(e) => setDeviceId(e.target.value)} placeholder="Optional" />
          </Field>
        </div>
        <button
          onClick={handleCreate}
          disabled={creating || !name || !gateName}
          className="rounded-full bg-[var(--color-kerala-green)] text-white px-5 py-2.5 text-sm font-medium disabled:opacity-60"
        >
          Create scanner
        </button>
      </div>

      <div className="rounded-2xl border border-black/10 bg-white overflow-hidden">
        {scanners.map((s) => (
          <div key={s.scannerId} className="flex items-center justify-between px-5 py-4 border-b border-black/5 last:border-0">
            <div>
              <p className="font-medium">{s.name}</p>
              <p className="text-xs text-black/45">{s.gateName}</p>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge label={s.active ? "Active" : "Disabled"} tone={s.active ? "success" : "danger"} />
              <button onClick={() => toggleActive(s)} className="text-xs font-medium text-[var(--color-areca)] hover:underline">
                {s.active ? "Disable" : "Enable"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
