"use client";

import { useEffect, useState } from "react";
import { Plus, Home, Building2, Warehouse, Factory } from "lucide-react";

interface SavedAddressItem {
  id: string;
  label: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

interface Props {
  customerId: string;
  initialAddresses: SavedAddressItem[];
}

export function AddressManager({ customerId, initialAddresses }: Props) {
  const [addresses, setAddresses] = useState<SavedAddressItem[]>(initialAddresses);
  const [showModal, setShowModal] = useState(false);
  const [label, setLabel] = useState("Office");
  const [phone, setPhone] = useState("");
  const [addressStr, setAddressStr] = useState("");
  const [city, setCity] = useState("Pune");
  const [pincode, setPincode] = useState("411001");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!showModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowModal(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showModal]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/customers/${customerId}/addresses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label,
          phone,
          address: addressStr,
          city,
          state: "Maharashtra",
          pincode,
          isDefault: addresses.length === 0,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save address");
        return;
      }

      setAddresses([...addresses, data.address]);
      setShowModal(false);
      setPhone("");
      setAddressStr("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save address");
    } finally {
      setLoading(false);
    }
  };

  const getIcon = (lbl: string) => {
    switch (lbl.toLowerCase()) {
      case "home":
        return <Home size={16} color="#2563EB" aria-hidden="true" />;
      case "warehouse":
        return <Warehouse size={16} color="#7C3AED" aria-hidden="true" />;
      case "factory":
        return <Factory size={16} color="#D97706" aria-hidden="true" />;
      default:
        return <Building2 size={16} color="var(--brand-red)" aria-hidden="true" />;
    }
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700 }}>Saved Customer Addresses</h2>
        <button
          type="button"
          onClick={() => {
            setError("");
            setShowModal(true);
          }}
          className="btn btn-primary btn-sm"
          style={{ gap: 4 }}
        >
          <Plus size={14} aria-hidden="true" /> Add Address
        </button>
      </div>

      <div className="bento-grid">
        {addresses.map((addr) => (
          <div key={addr.id} className="card" style={{ gridColumn: "span 6", padding: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {getIcon(addr.label)}
                <span style={{ fontWeight: 800, fontSize: 14 }}>{addr.label}</span>
              </div>
              {addr.isDefault && <span className="badge badge-green">Default Pickup</span>}
            </div>
            <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 6 }}>{addr.address}</p>
            <div style={{ fontSize: 12, fontWeight: 700 }}>
              {addr.city}, {addr.state} - {addr.pincode}
            </div>
            <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 4 }}>Phone: {addr.phone}</div>
          </div>
        ))}

        {addresses.length === 0 && (
          <div className="card" style={{ gridColumn: "span 12", textAlign: "center", padding: 24, color: "var(--text-muted)", fontSize: 13 }}>
            No saved addresses added yet. Click &ldquo;Add Address&rdquo; above.
          </div>
        )}
      </div>

      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-address-modal-title"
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
          <div className="card" style={{ width: 440, padding: 20 }}>
            <h2 id="add-address-modal-title" style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
              Add Saved Customer Address
            </h2>
            <form onSubmit={handleAdd} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {error && (
                <div
                  role="alert"
                  style={{
                    padding: "8px 12px",
                    background: "#FEE2E2",
                    color: "#991B1B",
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 500,
                  }}
                >
                  {error}
                </div>
              )}

              <div className="form-group">
                <label className="label" htmlFor="address-label">
                  Address Label (Home, Office, Warehouse, Factory)
                </label>
                <select
                  id="address-label"
                  className="select"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                >
                  <option value="Office">Office</option>
                  <option value="Home">Home</option>
                  <option value="Warehouse">Warehouse</option>
                  <option value="Factory">Factory</option>
                </select>
              </div>

              <div className="form-group">
                <label className="label" htmlFor="address-phone">
                  Contact Phone *
                </label>
                <input
                  id="address-phone"
                  type="text"
                  className="input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="label" htmlFor="address-street">
                  Full Street Address *
                </label>
                <input
                  id="address-street"
                  type="text"
                  className="input"
                  value={addressStr}
                  onChange={(e) => setAddressStr(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div className="form-group">
                  <label className="label" htmlFor="address-city">
                    City
                  </label>
                  <input
                    id="address-city"
                    type="text"
                    className="input"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="label" htmlFor="address-pincode">
                    Pincode
                  </label>
                  <input
                    id="address-pincode"
                    type="text"
                    className="input"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 10 }}>
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-ghost">
                  Cancel
                </button>
                <button type="submit" disabled={loading} className="btn btn-primary">
                  {loading ? "Saving..." : "Save Address"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
