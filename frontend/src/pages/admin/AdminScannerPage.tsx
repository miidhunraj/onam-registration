import { useEffect, useRef, useState, useCallback } from "react";
import QrScanner from "qr-scanner";
import { fetchAssignedScanners, scanCredential, AssignedScanner, ScanOutcome } from "../../services/adminApi";
import { ApiError } from "../../api/client";
import { Spinner } from "../../components/ui";

type ServerStatus = "ONLINE" | "OFFLINE" | "CONNECTING";
type CameraStatus = "IDLE" | "STARTING" | "ACTIVE" | "ERROR" | "PERMISSION_DENIED";

const RESULT_STYLES: Record<string, { bg: string; label: string }> = {
  VALID: { bg: "bg-[var(--color-leaf)]", label: "Entry approved" },
  ALREADY_USED: { bg: "bg-[var(--color-gold)]", label: "Already checked in" },
  INVALID: { bg: "bg-[var(--color-areca)]", label: "Invalid entry pass" },
  NOT_FOUND: { bg: "bg-[var(--color-areca)]", label: "Invalid entry pass" },
  CANCELLED: { bg: "bg-[var(--color-areca)]", label: "Ticket cancelled" },
  EXPIRED: { bg: "bg-[var(--color-areca)]", label: "Ticket expired" },
  WRONG_EVENT: { bg: "bg-[var(--color-areca)]", label: "Wrong event" },
  REFUNDED: { bg: "bg-[var(--color-areca)]", label: "Ticket refunded" },
  PAYMENT_NOT_APPROVED: { bg: "bg-[var(--color-areca)]", label: "Payment not approved" },
  NETWORK_ERROR: { bg: "bg-black", label: "Unable to validate ticket" },
};

export default function AdminScannerPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerRef = useRef<QrScanner | null>(null);
  const processingRef = useRef(false);

  const [scanners, setScanners] = useState<AssignedScanner[]>([]);
  const [activeScannerId, setActiveScannerId] = useState<string>("");
  const [serverStatus, setServerStatus] = useState<ServerStatus>("CONNECTING");
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>("IDLE");
  const [outcome, setOutcome] = useState<ScanOutcome | null>(null);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    fetchAssignedScanners()
      .then((r) => {
        setScanners(r.scanners);
        if (r.scanners.length > 0) setActiveScannerId(r.scanners[0].scannerId);
        setServerStatus("ONLINE");
      })
      .catch(() => setServerStatus("OFFLINE"));
  }, []);

  const activeScanner = scanners.find((s) => s.scannerId === activeScannerId);

  const handleDecoded = useCallback(
    async (credential: string) => {
      if (processingRef.current || !activeScanner) return;
      processingRef.current = true;
      try {
        const result = await scanCredential(credential, activeScanner.scannerId, activeScanner.gateName);
        setOutcome(result);
        setServerStatus("ONLINE");
      } catch (e) {
        setOutcome({ result: "NETWORK_ERROR" });
        if (e instanceof ApiError && e.status === 0) setServerStatus("OFFLINE");
      } finally {
        setTimeout(() => {
          processingRef.current = false;
        }, 1500);
      }
    },
    [activeScanner]
  );

  async function startCamera() {
    if (!videoRef.current) return;
    setCameraStatus("STARTING");
    try {
      const scanner = new QrScanner(
        videoRef.current,
        (result) => handleDecoded(result.data),
        { highlightScanRegion: true, highlightCodeOutline: true, maxScansPerSecond: 5 }
      );
      scannerRef.current = scanner;
      await scanner.start();
      setCameraStatus("ACTIVE");
      setScanning(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setCameraStatus(message.toLowerCase().includes("permission") ? "PERMISSION_DENIED" : "ERROR");
    }
  }

  function stopCamera() {
    scannerRef.current?.stop();
    scannerRef.current?.destroy();
    scannerRef.current = null;
    setScanning(false);
    setCameraStatus("IDLE");
  }

  useEffect(() => {
    return () => {
      scannerRef.current?.stop();
      scannerRef.current?.destroy();
    };
  }, []);

  async function retryConnection() {
    setServerStatus("CONNECTING");
    try {
      await fetchAssignedScanners();
      setServerStatus("ONLINE");
    } catch {
      setServerStatus("OFFLINE");
    }
  }

  const resultStyle = outcome ? RESULT_STYLES[outcome.result] ?? RESULT_STYLES.INVALID : null;

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <div className="px-5 py-4 flex items-center justify-between border-b border-white/10">
        <div>
          <p className="font-display text-lg">Onam 2026</p>
          <p className="text-xs text-white/50">{activeScanner?.gateName ?? "No gate selected"}</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span
            className={`h-2 w-2 rounded-full ${
              serverStatus === "ONLINE" ? "bg-green-400" : serverStatus === "CONNECTING" ? "bg-yellow-400" : "bg-red-500"
            }`}
          />
          {serverStatus === "ONLINE" ? "Scanner online" : serverStatus === "CONNECTING" ? "Connecting" : "Server error"}
        </div>
      </div>

      {scanners.length > 1 && (
        <div className="px-5 py-3 border-b border-white/10">
          <label className="text-xs text-white/50 block mb-1">Gate / Scanner</label>
          <select
            value={activeScannerId}
            onChange={(e) => setActiveScannerId(e.target.value)}
            className="w-full bg-white/10 rounded-lg px-3 py-2 text-sm"
          >
            {scanners.map((s) => (
              <option key={s.scannerId} value={s.scannerId} className="text-black">
                {s.name} - {s.gateName}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="flex-1 flex flex-col items-center justify-center p-5 relative">
        {serverStatus === "OFFLINE" && (
          <div className="text-center max-w-xs">
            <p className="font-display text-xl mb-2">Unable to connect to validation server.</p>
            <p className="text-sm text-white/60 mb-6">Entry cannot be verified right now. Do not approve entry offline.</p>
            <button onClick={retryConnection} className="rounded-full bg-white text-black px-6 py-2.5 text-sm font-medium">
              Retry connection
            </button>
          </div>
        )}

        {serverStatus === "ONLINE" && !scanning && (
          <div className="text-center">
            {cameraStatus === "PERMISSION_DENIED" && (
              <p className="text-sm text-red-400 mb-4">Camera permission denied. Enable it in your browser settings.</p>
            )}
            {cameraStatus === "ERROR" && <p className="text-sm text-red-400 mb-4">Camera error. Try reconnecting.</p>}
            <button
              onClick={startCamera}
              disabled={!activeScanner || cameraStatus === "STARTING"}
              className="rounded-full bg-white text-black px-8 py-4 text-lg font-medium disabled:opacity-50 inline-flex items-center gap-2"
            >
              {cameraStatus === "STARTING" && <Spinner size={20} />}
              Start camera
            </button>
            {!activeScanner && <p className="text-xs text-white/40 mt-3">No scanner assigned yet.</p>}
          </div>
        )}

        {scanning && (
          <div className="w-full max-w-sm">
            <video ref={videoRef} className="w-full rounded-2xl aspect-square object-cover" />
            <button onClick={stopCamera} className="mt-4 w-full rounded-full border border-white/30 px-5 py-2.5 text-sm">
              Stop camera
            </button>
          </div>
        )}

        {outcome && resultStyle && (
          <div
            className={`absolute inset-0 ${resultStyle.bg} flex flex-col items-center justify-center text-center px-6 z-10`}
            role="status"
          >
            <p className="font-display text-4xl mb-3">{resultStyle.label}</p>
            {outcome.attendeeName && <p className="text-lg mb-1">{outcome.attendeeName}</p>}
            {outcome.ticket?.ticketNumber && <p className="text-sm text-white/80">{outcome.ticket.ticketNumber}</p>}
            {outcome.previousCheckIn && (
              <p className="text-sm text-white/80 mt-2">
                Previously checked in at {outcome.previousCheckIn.gate}, {new Date(outcome.previousCheckIn.at).toLocaleTimeString()}
              </p>
            )}
            <button
              onClick={() => setOutcome(null)}
              className="mt-8 rounded-full bg-white/20 px-6 py-3 text-base font-medium"
            >
              Ready for next scan
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
