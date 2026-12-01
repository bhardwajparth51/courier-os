"use client";

import { useEffect, useState } from "react";
import { X, RefreshCw, Undo2 } from "lucide-react";

interface FailedDeliveryModalProps {
  shipmentId: string;
  awbNumber: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function FailedDeliveryModal({ shipmentId, awbNumber, onClose, onSuccess }: FailedDeliveryModalProps) {
  const [reason, setReason] = useState("CUSTOMER_UNAVAILABLE");
  const [action, setAction] = useState<"RETRY_TOMORROW" | "RETURN_TO_ORIGIN">("RETRY_TOMORROW");
  const [remarks, setRemarks] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/deliveries/${shipmentId}/failed`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, action, remarks }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to record attempt");

      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="failed-delivery-dialog-title"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.5)",
        backdropFilter: "blur(3px)",
        zIndex: 90,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div className="card" style={{ width: "100%", maxWidth: 440, padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h2 id="failed-delivery-dialog-title" style={{ fontSize: 16, fontWeight: 700, color: "#B45309" }}>
              Record Failed Delivery Attempt
            </h2>
            <p style={{ fontSize: 11.5, color: "var(--text-muted)" }}>AWB: {awbNumber}</p>
          </div>
          <button
            type="button"
            aria-label="Close failed delivery modal"
            onClick={onClose}
            className="btn btn-ghost btn-sm"
            style={{ padding: 4 }}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
          {error && (
            <div role="alert" style={{ padding: 8, background: "#FEE2E2", color: "#991B1B", borderRadius: 6, fontSize: 12 }}>
              {error}
            </div>
          )}

          <div className="form-group">
            <label className="label" htmlFor="failed-reason">
              Failure Reason *
            </label>
            <select
              id="failed-reason"
              className="select"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            >
              <option value="CUSTOMER_UNAVAILABLE">Customer Unavailable at Address</option>
              <option value="WRONG_ADDRESS">Incomplete / Wrong Delivery Address</option>
              <option value="REFUSED">Customer Refused Package</option>
              <option value="PHONE_UNREACHABLE">Phone Unreachable / Switched Off</option>
            </select>
          </div>

          <div className="form-group">
            <span id="resolution-action-label" className="label">
              Resolution Action *
            </span>
            <div role="group" aria-labelledby="resolution-action-label" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <button
                type="button"
                aria-pressed={action === "RETRY_TOMORROW"}
                onClick={() => setAction("RETRY_TOMORROW")}
                style={{
                  padding: 12,
                  borderRadius: 8,
                  border: `2px solid ${action === "RETRY_TOMORROW" ? "var(--brand-red)" : "var(--border)"}`,
                  background: action === "RETRY_TOMORROW" ? "var(--brand-red-light)" : "white",
                  cursor: "pointer",
                  textAlign: "center",
                }}
              >
                <RefreshCw size={16} color="var(--brand-red)" aria-hidden="true" style={{ margin: "0 auto 4px" }} />
                <div style={{ fontSize: 12, fontWeight: 700, color: "#111827" }}>Retry Tomorrow</div>
              </button>

              <button
                type="button"
                aria-pressed={action === "RETURN_TO_ORIGIN"}
                onClick={() => setAction("RETURN_TO_ORIGIN")}
                style={{
                  padding: 12,
                  borderRadius: 8,
                  border: `2px solid ${action === "RETURN_TO_ORIGIN" ? "#B91C1C" : "var(--border)"}`,
                  background: action === "RETURN_TO_ORIGIN" ? "#FEE2E2" : "white",
                  cursor: "pointer",
                  textAlign: "center",
                }}
              >
                <Undo2 size={16} color="#B91C1C" aria-hidden="true" style={{ margin: "0 auto 4px" }} />
                <div style={{ fontSize: 12, fontWeight: 700, color: "#B91C1C" }}>Return to Origin (RTO)</div>
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="label" htmlFor="failed-remarks">
              Remarks / Delivery Notes
            </label>
            <input
              id="failed-remarks"
              type="text"
              className="input"
              placeholder="e.g. Door locked, neighbor notified"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 10 }}>
            <button type="button" onClick={onClose} className="btn btn-ghost">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn btn-primary">
              Save Attempt
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
