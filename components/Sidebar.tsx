"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Role as PrismaRole } from "@prisma/client";
import NotificationBell from "@/components/NotificationBell";
import {
  Package,
  LayoutDashboard,
  PackageSearch,
  ClipboardList,
  Users,
  Archive,
  Settings,
  LogOut,
  ScanBarcode,
  CreditCard,
  MapPin,
  Receipt,
  BookOpen,
  UserCog,
  Landmark,
  Wallet,
  Menu,
  X,
  ArrowDownUp,
  Activity,
} from "lucide-react";

type PortalGroup = "OWNER" | "EMPLOYEE" | "CUSTOMER";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
}

interface NavSection {
  section?: string;
  items: NavItem[];
}

const NAV_CONFIG: Record<PortalGroup, NavSection[]> = {
  OWNER: [
    {
      section: "Overview & Operations",
      items: [
        { label: "Dashboard", href: "/owner/dashboard", icon: LayoutDashboard },
        { label: "Shipments & Logistics", href: "/owner/shipments", icon: PackageSearch },
        { label: "Scan & Dispatch", href: "/owner/scan", icon: ScanBarcode },
        { label: "Customers & CRM", href: "/owner/customers", icon: Users },
      ],
    },
    {
      section: "Finance & Admin",
      items: [
        { label: "Finance & Accounts", href: "/owner/finance", icon: Landmark },
        { label: "Master Data", href: "/owner/master-data", icon: Archive },
        { label: "Rate Card", href: "/owner/rates", icon: CreditCard },
        { label: "Staff & Operations", href: "/owner/employees", icon: UserCog },
        { label: "Import & Export", href: "/owner/import-export", icon: ArrowDownUp },
        { label: "System Health", href: "/owner/system-health", icon: Activity },
        { label: "Settings", href: "/owner/settings", icon: Settings },
      ],
    },
  ],

  EMPLOYEE: [
    {
      section: "Daily Counter",
      items: [
        { label: "Dashboard", href: "/employee/dashboard", icon: LayoutDashboard },
        { label: "Create Booking", href: "/employee/shipments/new", icon: BookOpen },
        { label: "All Consignments", href: "/employee/shipments", icon: ClipboardList },
        { label: "Scan & Dispatch", href: "/employee/scan", icon: ScanBarcode },
      ],
    },
    {
      section: "Finance & Directory",
      items: [
        { label: "Cashbook & Drawer", href: "/employee/cashbook", icon: Wallet },
        { label: "Expense Claims", href: "/employee/expenses", icon: Receipt },
        { label: "Customers Directory", href: "/employee/customers", icon: Users },
      ],
    },
  ],

  CUSTOMER: [
    {
      section: "Logistics",
      items: [
        { label: "Dashboard", href: "/customer/dashboard", icon: LayoutDashboard },
        { label: "Book Shipment", href: "/customer/book", icon: Package },
        { label: "Track Consignment", href: "/customer/track", icon: MapPin },
      ],
    },
    {
      section: "Account & Billing",
      items: [
        { label: "Saved Addresses", href: "/customer/addresses", icon: MapPin },
        { label: "Invoices", href: "/customer/invoices", icon: Receipt },
      ],
    },
  ],
};

interface SidebarProps {
  role: PrismaRole | PortalGroup;
  userName?: string | null;
  userEmail?: string | null;
}

const ROLE_LABELS: Record<string, string> = {
  OWNER: "Franchise Owner",
  MANAGER: "Branch Manager",
  COUNTER_STAFF: "Counter Staff",
  DELIVERY_STAFF: "Delivery Staff",
  ACCOUNTS: "Accounts",
  READ_ONLY: "Read Only",
  EMPLOYEE: "Staff",
  CUSTOMER: "Customer",
};

function getPortalGroup(role: PrismaRole | PortalGroup): PortalGroup {
  if (role === "OWNER") return "OWNER";
  if (role === "CUSTOMER") return "CUSTOMER";
  return "EMPLOYEE";
}

export default function Sidebar({ role, userName, userEmail }: SidebarProps) {
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const mobileOpen = openPath === pathname;

  // Close mobile sidebar on Escape key
  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenPath(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  const portalGroup = getPortalGroup(role);

  const roleColor: Record<PortalGroup, string> = {
    OWNER: "#B91C1C",
    EMPLOYEE: "#1D4ED8",
    CUSTOMER: "#15803D",
  };

  const roleColorBg: Record<PortalGroup, string> = {
    OWNER: "#FFEBEE",
    EMPLOYEE: "#DBEAFE",
    CUSTOMER: "#DCFCE7",
  };

  const sections = NAV_CONFIG[portalGroup];

  return (
    <>
      {/* Mobile Header Bar */}
      <div className="mobile-header">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            aria-hidden="true"
            style={{
              width: 30,
              height: 30,
              background: "#B91C1C",
              borderRadius: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Package size={16} color="white" aria-hidden="true" />
          </div>
          <span style={{ fontFamily: "Outfit, sans-serif", fontSize: 16, fontWeight: 700, color: "#111827" }}>
            CourierOS
          </span>
        </div>
        <button
          type="button"
          onClick={() => setOpenPath(mobileOpen ? null : pathname)}
          className="btn btn-ghost btn-sm"
          style={{ padding: 6 }}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          aria-controls="sidebar-navigation"
        >
          {mobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
      </div>

      {/* Backdrop for mobile */}
      {mobileOpen && (
        <div
          className="sidebar-overlay"
          aria-hidden="true"
          onClick={() => setOpenPath(null)}
        />
      )}

      {/* Sidebar Drawer / Fixed Panel */}
      <aside id="sidebar-navigation" className={`sidebar ${mobileOpen ? "mobile-open" : ""}`} aria-label="Primary sidebar">
        {/* Logo */}
        <div
          style={{
            padding: "18px 16px 14px",
            borderBottom: "1px solid #E5E7EB",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              aria-hidden="true"
              style={{
                width: 32,
                height: 32,
                background: "#C2410C",
                borderRadius: 10,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Package size={17} color="white" aria-hidden="true" />
            </div>
            <div>
              <div
                style={{
                  fontFamily: "Outfit, sans-serif",
                  fontSize: 15,
                  fontWeight: 700,
                  color: "#111827",
                  lineHeight: 1.2,
                }}
              >
                CourierOS
              </div>
              <div style={{ fontSize: 10.5, color: "#475569", lineHeight: 1.2 }}>
                DTDC Franchise
              </div>
            </div>
          </div>
          {/* Close button inside sidebar on mobile */}
          <button
            type="button"
            className="mobile-close-btn"
            aria-label="Close navigation menu"
            onClick={() => setOpenPath(null)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Nav Links */}
        <nav aria-label="Main navigation" style={{ flex: 1, overflowY: "auto", padding: "10px 10px" }}>
          {sections.map((group, gi) => (
            <div key={gi} style={{ marginBottom: 4 }}>
              {group.section && (
                <div className="nav-section-label">{group.section}</div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  (item.href !== `/${portalGroup.toLowerCase()}/dashboard` &&
                    pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`nav-item${isActive ? " active" : ""}`}
                  >
                    <Icon size={16} aria-hidden="true" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* User info & Sign out */}
        <div
          style={{
            borderTop: "1px solid #E5E7EB",
            padding: "12px 12px",
          }}
        >
          {/* Role badge */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "3px 8px",
              background: roleColorBg[portalGroup],
              borderRadius: 99,
              marginBottom: 10,
            }}
          >
            <div
              aria-hidden="true"
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: roleColor[portalGroup],
              }}
            />
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: roleColor[portalGroup],
              }}
            >
              {ROLE_LABELS[role] ?? "Staff"}
            </span>
          </div>

          {/* User Profile Info */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 9,
              marginBottom: 10,
            }}
          >
            <div
              aria-hidden="true"
              style={{
                width: 32,
                height: 32,
                background: "#F3F4F6",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 13,
                fontWeight: 600,
                color: "#374151",
                flexShrink: 0,
              }}
            >
              {userName?.[0]?.toUpperCase() ?? "U"}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#111827",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {userName ?? "User"}
              </div>
              <div
                style={{
                  fontSize: 11.5,
                  color: "#475569",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {userEmail}
              </div>
            </div>
            <NotificationBell />
          </div>

          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="btn btn-ghost btn-sm"
            style={{ width: "100%", justifyContent: "flex-start", gap: 8, color: "#475569" }}
          >
            <LogOut size={14} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
