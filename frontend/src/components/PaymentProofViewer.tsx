import { useEffect, useState } from "react";
import { paymentProofUrl } from "../services/adminApi";

interface PaymentProofViewerProps {
  paymentId: string;
}

export default function PaymentProofViewer({
  paymentId,
}: PaymentProofViewerProps) {
  const [open, setOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [imageUrl]);

  async function handleOpen() {
    setOpen(true);
    setError(null);

    if (imageUrl) {
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(paymentProofUrl(paymentId), {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(
          response.status === 404
            ? "Payment proof was not found."
            : `Could not load payment proof (${response.status}).`
        );
      }

      const blob = await response.blob();
      setImageUrl(URL.createObjectURL(blob));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load payment proof."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleClose() {
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="text-sm font-medium underline underline-offset-2"
      >
        View proof
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Payment proof"
          onClick={handleClose}
        >
          <div
            className="relative max-h-[92vh] max-w-5xl overflow-auto rounded-2xl bg-white p-4 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={handleClose}
              className="absolute right-3 top-3 z-10 rounded-full bg-black px-3 py-1 text-lg font-bold text-white"
              aria-label="Close payment proof"
            >
              ×
            </button>

            <div className="flex min-h-[240px] min-w-[280px] items-center justify-center">
              {loading && (
                <p className="text-sm text-slate-600">
                  Loading payment proof...
                </p>
              )}

              {!loading && error && (
                <div className="text-center">
                  <p className="text-sm text-red-600">{error}</p>

                  <button
                    type="button"
                    onClick={() => {
                      setImageUrl(null);
                      handleOpen();
                    }}
                    className="mt-3 rounded-lg border px-4 py-2 text-sm"
                  >
                    Try again
                  </button>
                </div>
              )}

              {!loading && !error && imageUrl && (
                <img
                  src={imageUrl}
                  alt="Payment proof"
                  className="max-h-[82vh] max-w-full rounded-xl object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
