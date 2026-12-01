import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const { mockAuth, mockPrisma, mockShipmentCreate, mockAddAddress, mockCreatePickup } = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockPrisma: {
    permission: { findUnique: vi.fn(), findMany: vi.fn(), upsert: vi.fn() },
    user: { findUnique: vi.fn(), findMany: vi.fn(), update: vi.fn(), create: vi.fn() },
    customer: { findUnique: vi.fn(), findFirst: vi.fn(), create: vi.fn() },
    shipment: { findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn() },
    activityLog: { findMany: vi.fn() },
    branch: { findFirst: vi.fn(), create: vi.fn() },
    surchargeConfig: { findFirst: vi.fn(), create: vi.fn() },
    notification: { findUnique: vi.fn() },
    $transaction: vi.fn(),
  },
  mockShipmentCreate: vi.fn(),
  mockAddAddress: vi.fn(),
  mockCreatePickup: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: mockAuth,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

vi.mock("@/lib/services/finance.service", () => ({
  FinanceService: {
    getExecutiveFinanceDashboard: vi.fn().mockResolvedValue({ revenue: 0 }),
  },
}));

vi.mock("@/lib/services/customer.service", () => ({
  CustomerService: {
    lookupByPhone: vi.fn().mockResolvedValue({ id: "cust-1", name: "Demo Customer" }),
    addAddress: mockAddAddress,
  },
}));

vi.mock("@/lib/services/pickup.service", () => ({
  PickupService: {
    createPickupRequest: mockCreatePickup,
  },
}));

vi.mock("@/lib/services/notification.service", () => ({
  getInAppNotifications: vi.fn().mockResolvedValue({ notifications: [], unreadCount: 0 }),
  markNotificationAsRead: vi.fn().mockResolvedValue({ id: "notif-1", isRead: true }),
  markAllNotificationsAsRead: vi.fn().mockResolvedValue({ count: 1 }),
  archiveNotification: vi.fn().mockResolvedValue({ id: "notif-1", isArchived: true }),
  createInAppNotification: vi.fn().mockResolvedValue({ id: "notif-new" }),
}));

vi.mock("@/lib/services/shipment.service", () => ({
  ShipmentService: {
    createShipment: mockShipmentCreate,
    updateStatus: vi.fn().mockResolvedValue({ id: "shp-1", status: "COLLECTED" }),
    simulateNextStatus: vi.fn().mockResolvedValue({ id: "shp-1", status: "AWAITING_PICKUP" }),
    cancelShipment: vi.fn().mockResolvedValue({ id: "shp-1", status: "CANCELLED" }),
  },
}));

vi.mock("@/lib/services/export.service", () => ({
  exportShipments: vi.fn().mockResolvedValue(Buffer.from("xlsx")),
  exportCustomers: vi.fn().mockResolvedValue(Buffer.from("xlsx")),
  exportFinance: vi.fn().mockResolvedValue(Buffer.from("xlsx")),
  exportCOD: vi.fn().mockResolvedValue(Buffer.from("xlsx")),
  exportEmployees: vi.fn().mockResolvedValue(Buffer.from("xlsx")),
  exportRateCard: vi.fn().mockResolvedValue(Buffer.from("xlsx")),
  exportBackupJSON: vi.fn().mockResolvedValue("{}"),
}));

vi.mock("@/lib/services/import.service", () => ({
  importCustomers: vi.fn().mockResolvedValue({ success: true, inserted: 1, skipped: 0, errors: [] }),
  importEmployees: vi.fn(),
  importZonePincodes: vi.fn(),
  importRateSlabs: vi.fn(),
  getCustomerImportTemplate: vi.fn().mockReturnValue(Buffer.from("tpl")),
  getPincodeImportTemplate: vi.fn().mockReturnValue(Buffer.from("tpl")),
}));

vi.mock("@/lib/services/settings.service", () => ({
  getSecurityLogs: vi.fn().mockResolvedValue({ logs: [], total: 0, pages: 0 }),
}));

vi.mock("@/lib/services/rbac.service", async () => {
  const actual = await vi.importActual<typeof import("@/lib/services/rbac.service")>(
    "@/lib/services/rbac.service"
  );
  return {
    ...actual,
    getAllUsers: vi.fn().mockResolvedValue([]),
    getAllPermissions: vi.fn().mockResolvedValue([]),
    updateUserRole: vi.fn().mockResolvedValue({ id: "u1", role: "MANAGER" }),
  };
});

import { GET as getSecurity, PATCH as patchSecurity } from "@/app/api/settings/security/route";
import { GET as getData, POST as postData } from "@/app/api/data/route";
import { GET as getFinanceDashboard } from "@/app/api/finance/dashboard/route";
import { GET as lookupCustomer } from "@/app/api/customers/lookup/route";
import { POST as postCustomerAddress } from "@/app/api/customers/[id]/addresses/route";
import { GET as getShipments, POST as postShipments } from "@/app/api/shipments/route";
import { GET as getShipmentById, DELETE as deleteShipmentById } from "@/app/api/shipments/[id]/route";
import { PATCH as patchShipmentStatus } from "@/app/api/shipments/[id]/status/route";
import { POST as postPickups } from "@/app/api/pickups/route";
import { PATCH as patchNotifications } from "@/app/api/notifications/route";
import { GET as getTrackingByAwb } from "@/app/api/tracking/[awb]/route";

describe("API Authentication & RBAC Enforcement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.permission.findUnique.mockResolvedValue(null);
    delete process.env.ALLOW_DEMO_FALLBACK;
  });

  describe("Unauthenticated requests return 401", () => {
    beforeEach(() => {
      mockAuth.mockResolvedValue(null);
    });

    it("rejects unauthenticated requests across protected endpoints", async () => {
      const resSecurity = await getSecurity(new NextRequest("http://localhost/api/settings/security"));
      expect(resSecurity.status).toBe(401);

      const resData = await getData(new NextRequest("http://localhost/api/data?type=shipments"));
      expect(resData.status).toBe(401);

      const resFinance = await getFinanceDashboard();
      expect(resFinance.status).toBe(401);

      const resLookup = await lookupCustomer(new Request("http://localhost/api/customers/lookup?phone=9876543210"));
      expect(resLookup.status).toBe(401);

      const resShipments = await getShipments(new Request("http://localhost/api/shipments"));
      expect(resShipments.status).toBe(401);

      const resShipmentDetail = await getShipmentById(
        new Request("http://localhost/api/shipments/shp-1"),
        { params: Promise.resolve({ id: "shp-1" }) }
      );
      expect(resShipmentDetail.status).toBe(401);

      const resAddress = await postCustomerAddress(
        new Request("http://localhost/api/customers/cust-1/addresses", {
          method: "POST",
          body: JSON.stringify({}),
        }),
        { params: Promise.resolve({ id: "cust-1" }) }
      );
      expect(resAddress.status).toBe(401);
    });
  });

  describe("CUSTOMER role boundaries return 403 on staff/owner endpoints", () => {
    beforeEach(() => {
      mockAuth.mockResolvedValue({
        user: { id: "cust-user-1", email: "cust1@dtdc.demo", name: "Customer One", role: "CUSTOMER" },
      });
    });

    it("forbids CUSTOMER from /api/settings/security", async () => {
      const res = await getSecurity(new NextRequest("http://localhost/api/settings/security"));
      expect(res.status).toBe(403);

      const patchRes = await patchSecurity(
        new NextRequest("http://localhost/api/settings/security", {
          method: "PATCH",
          body: JSON.stringify({ action: "updateRole", userId: "u1", role: "OWNER" }),
        })
      );
      expect(patchRes.status).toBe(403);
    });

    it("forbids CUSTOMER from /api/data exports and imports", async () => {
      const getRes = await getData(new NextRequest("http://localhost/api/data?type=shipments"));
      expect(getRes.status).toBe(403);

      const formData = new FormData();
      formData.append("file", new File(["test"], "customers.xlsx"));
      const postRes = await postData(
        new NextRequest("http://localhost/api/data?type=customers", {
          method: "POST",
          body: formData,
        })
      );
      expect(postRes.status).toBe(403);
    });

    it("forbids CUSTOMER from /api/finance/dashboard", async () => {
      const res = await getFinanceDashboard();
      expect(res.status).toBe(403);
    });

    it("forbids CUSTOMER from /api/customers/lookup", async () => {
      const res = await lookupCustomer(new Request("http://localhost/api/customers/lookup?phone=9876543210"));
      expect(res.status).toBe(403);
    });

    it("allows CUSTOMER to add an address to their own record (201), forbids others (403), and validates payload (400)", async () => {
      mockPrisma.customer.findUnique.mockResolvedValueOnce({ userId: "cust-user-1" });
      mockAddAddress.mockResolvedValueOnce({
        id: "addr-1",
        label: "Office",
        phone: "9822012345",
        address: "12 MG Road",
        city: "Pune",
        state: "Maharashtra",
        pincode: "411001",
      });

      const ownRes = await postCustomerAddress(
        new Request("http://localhost/api/customers/cust-1/addresses", {
          method: "POST",
          body: JSON.stringify({
            label: "Office",
            phone: "9822012345",
            address: "12 MG Road",
            city: "Pune",
            state: "Maharashtra",
            pincode: "411001",
          }),
        }),
        { params: Promise.resolve({ id: "cust-1" }) }
      );
      expect(ownRes.status).toBe(201);

      mockPrisma.customer.findUnique.mockResolvedValueOnce({ userId: "cust-user-2" });
      const otherRes = await postCustomerAddress(
        new Request("http://localhost/api/customers/cust-2/addresses", {
          method: "POST",
          body: JSON.stringify({
            label: "Office",
            phone: "9822012345",
            address: "12 MG Road",
            city: "Pune",
            pincode: "411001",
          }),
        }),
        { params: Promise.resolve({ id: "cust-2" }) }
      );
      expect(otherRes.status).toBe(403);

      mockPrisma.customer.findUnique.mockResolvedValueOnce({ userId: "cust-user-1" });
      const invalidRes = await postCustomerAddress(
        new Request("http://localhost/api/customers/cust-1/addresses", {
          method: "POST",
          body: JSON.stringify({ label: "", phone: "12", address: "" }),
        }),
        { params: Promise.resolve({ id: "cust-1" }) }
      );
      expect(invalidRes.status).toBe(400);
      const errBody = await invalidRes.json();
      expect(errBody.error).toBe("Validation failed");
    });

    it("forbids CUSTOMER from viewing another user's shipment and allows viewing their own", async () => {
      mockPrisma.shipment.findFirst.mockResolvedValueOnce({
        id: "shp-other",
        awbNumber: "DTDC999999999",
        customer: { userId: "cust-user-2" },
      });

      const forbiddenRes = await getShipmentById(
        new Request("http://localhost/api/shipments/shp-other"),
        { params: Promise.resolve({ id: "shp-other" }) }
      );
      expect(forbiddenRes.status).toBe(403);

      mockPrisma.shipment.findFirst.mockResolvedValueOnce({
        id: "shp-own",
        awbNumber: "DTDC111111111",
        customer: { userId: "cust-user-1" },
      });
      mockPrisma.activityLog.findMany.mockResolvedValueOnce([]);

      const ownRes = await getShipmentById(
        new Request("http://localhost/api/shipments/shp-own"),
        { params: Promise.resolve({ id: "shp-own" }) }
      );
      expect(ownRes.status).toBe(200);
    });

    it("forbids CUSTOMER from DELETE /api/shipments/[id] and PATCH /api/shipments/[id]/status", async () => {
      const delRes = await deleteShipmentById(
        new Request("http://localhost/api/shipments/shp-1", { method: "DELETE" }),
        { params: Promise.resolve({ id: "shp-1" }) }
      );
      expect(delRes.status).toBe(403);

      const patchRes = await patchShipmentStatus(
        new Request("http://localhost/api/shipments/shp-1/status", {
          method: "PATCH",
          body: JSON.stringify({ status: "DELIVERED" }),
        }),
        { params: Promise.resolve({ id: "shp-1" }) }
      );
      expect(patchRes.status).toBe(403);
    });

    it("derives customerId server-side when CUSTOMER creates a shipment", async () => {
      mockPrisma.customer.findUnique.mockResolvedValueOnce({ id: "server-cust-1" });
      mockShipmentCreate.mockResolvedValueOnce({ shipment: { id: "shp-new", awbNumber: "DTDC123" } });

      const res = await postShipments(
        new Request("http://localhost/api/shipments", {
          method: "POST",
          body: JSON.stringify({
            customerId: "spoofed-customer-id",
            senderName: "Customer One",
            senderPhone: "9822012345",
            senderAddress: "12 MG Road",
            senderCity: "Pune",
            receiverName: "Receiver",
            receiverPhone: "9811098765",
            receiverAddress: "45 Park St",
            receiverCity: "Delhi",
            weight: 1.5,
            serviceType: "STANDARD",
            paymentMethod: "UPI",
          }),
        })
      );

      expect(res.status).toBe(201);
      expect(mockShipmentCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          customerId: "server-cust-1",
        })
      );
    });

    it("validates POST /api/pickups and PATCH /api/notifications payloads with Zod", async () => {
      const badPickup = await postPickups(
        new Request("http://localhost/api/pickups", {
          method: "POST",
          body: JSON.stringify({ senderName: "", senderPhone: "12", address: "" }),
        })
      );
      expect(badPickup.status).toBe(400);
      expect((await badPickup.json()).error).toBe("Validation failed");

      const badNotif = await patchNotifications(
        new NextRequest("http://localhost/api/notifications", {
          method: "PATCH",
          body: JSON.stringify({ action: "archive", id: "" }),
        })
      );
      expect(badNotif.status).toBe(400);
      expect((await badNotif.json()).error).toBe("Validation failed");
    });
  });

  describe("OWNER & validation behavior", () => {
    beforeEach(() => {
      mockAuth.mockResolvedValue({
        user: { id: "owner-1", email: "owner@dtdc.demo", name: "Owner", role: "OWNER" },
      });
    });

    it("allows OWNER on /api/settings/security and validates body with Zod", async () => {
      const validGet = await getSecurity(new NextRequest("http://localhost/api/settings/security?section=users"));
      expect(validGet.status).toBe(200);

      const badPatch = await patchSecurity(
        new NextRequest("http://localhost/api/settings/security", {
          method: "PATCH",
          body: JSON.stringify({ action: "updateRole", userId: "", role: "BOGUS" }),
        })
      );
      expect(badPatch.status).toBe(400);
      const errBody = await badPatch.json();
      expect(errBody.error).toBe("Validation failed");
    });

    it("returns 404 on /api/tracking/[awb] when AWB is missing and ALLOW_DEMO_FALLBACK is disabled", async () => {
      mockPrisma.shipment.findFirst.mockResolvedValueOnce(null);
      const res = await getTrackingByAwb(new Request("http://localhost/api/tracking/UNKNOWN123"), {
        params: Promise.resolve({ awb: "UNKNOWN123" }),
      });
      expect(res.status).toBe(404);
    });
  });
});
