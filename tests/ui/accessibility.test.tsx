import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";

const { mockPush, mockRefresh, mockSignIn, mockSignOut, mockPathname, mockSearchParams } = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockRefresh: vi.fn(),
  mockSignIn: vi.fn(),
  mockSignOut: vi.fn(),
  mockPathname: vi.fn(() => "/owner/dashboard"),
  mockSearchParams: vi.fn(() => new URLSearchParams()),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh, back: vi.fn() }),
  usePathname: () => mockPathname(),
  useSearchParams: () => mockSearchParams(),
}));

vi.mock("next-auth/react", () => ({
  signIn: mockSignIn,
  signOut: mockSignOut,
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import LoginPage from "@/app/login/page";
import CustomerTrackPage from "@/app/customer/track/page";
import CustomerNewPickupPage from "@/app/customer/pickups/new/page";
import Sidebar from "@/components/Sidebar";
import { CreateShipmentWizard } from "@/components/shipments/CreateShipmentWizard";
import { AddressManager } from "@/components/crm/AddressManager";

describe("WCAG 2.1 AA Accessibility & UI Interactions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ notifications: [], unreadCount: 0 }),
    }) as unknown as typeof fetch;
  });

  describe("LoginPage", () => {
    it("renders with zero axe violations and supports accessible password toggle and alert errors", async () => {
      const user = userEvent.setup();
      mockSignIn.mockResolvedValueOnce({ error: "CredentialsSignin" });

      const { container } = render(<LoginPage />);

      // Main landmark present
      expect(screen.getByRole("main")).toBeInTheDocument();

      // Label associations
      const emailInput = screen.getByLabelText(/email address/i);
      const passwordInput = screen.getByLabelText(/^password$/i);
      expect(emailInput).toBeInTheDocument();
      expect(passwordInput).toHaveAttribute("type", "password");

      // Password toggle button with aria-pressed
      const toggleBtn = screen.getByRole("button", { name: /show password/i });
      expect(toggleBtn).toHaveAttribute("aria-pressed", "false");
      await user.click(toggleBtn);
      expect(passwordInput).toHaveAttribute("type", "text");
      expect(screen.getByRole("button", { name: /hide password/i })).toHaveAttribute("aria-pressed", "true");

      // Demo quick-fill & error alert
      await user.click(screen.getByRole("button", { name: "Owner" }));
      expect(emailInput).toHaveValue("owner@dtdc.demo");

      await user.click(screen.getByRole("button", { name: /sign in to courieros/i }));
      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent(/invalid email or password/i);

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("CustomerTrackPage", () => {
    it("renders with zero axe violations, associated label, proper heading order, and error alerts", async () => {
      const user = userEvent.setup();
      mockSearchParams.mockReturnValue(new URLSearchParams());

      const { container } = render(<CustomerTrackPage />);

      const awbInput = screen.getByLabelText(/consignment awb number/i);
      expect(awbInput).toBeInTheDocument();

      // Test 404 alert
      (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: "Shipment not found" }),
      });

      await user.type(awbInput, "DTDC000000");
      await user.click(screen.getByRole("button", { name: /track parcel/i }));

      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent(/shipment not found/i);

      // Test successful tracking heading hierarchy (h1 -> h2)
      (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          shipment: {
            awbNumber: "DTDC123456789",
            status: "IN_TRANSIT",
            senderCity: "Pune",
            receiverName: "Ravi Kumar",
            receiverCity: "Delhi",
            expectedDelivery: new Date().toISOString(),
            branch: { name: "DTDC Pune" },
            trackingEvents: [
              {
                id: "ev-1",
                status: "BOOKED",
                location: "Pune",
                description: "Booked",
                timestamp: new Date().toISOString(),
              },
            ],
          },
        }),
      });

      await user.click(screen.getByRole("button", { name: /track parcel/i }));
      const timelineHeading = await screen.findByRole("heading", { level: 2, name: /parcel journey timeline/i });
      expect(timelineHeading).toBeInTheDocument();

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("Sidebar", () => {
    it("renders with zero axe violations, aria-current on active link, and Escape closes mobile menu", async () => {
      const user = userEvent.setup();
      mockPathname.mockReturnValue("/owner/dashboard");

      const { container } = render(
        <Sidebar role="OWNER" userName="Pankaj Mehta" userEmail="owner@dtdc.demo" />
      );

      await waitFor(() => {
        expect(globalThis.fetch).toHaveBeenCalledWith("/api/notifications");
      });

      const activeLink = screen.getByRole("link", { name: /dashboard/i });
      expect(activeLink).toHaveAttribute("aria-current", "page");

      const closeBtn = screen.getByRole("button", { name: /close navigation menu/i });
      expect(closeBtn).toBeInTheDocument();

      const toggleBtn = screen.getByRole("button", { name: /toggle navigation menu/i });
      expect(toggleBtn).toHaveAttribute("aria-expanded", "false");
      await user.click(toggleBtn);
      expect(toggleBtn).toHaveAttribute("aria-expanded", "true");

      await user.keyboard("{Escape}");
      expect(toggleBtn).toHaveAttribute("aria-expanded", "false");

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it("renders staff roles such as MANAGER using the employee portal navigation", async () => {
      mockPathname.mockReturnValue("/employee/dashboard");
      render(<Sidebar role="MANAGER" userName="Manager One" userEmail="mgr@dtdc.demo" />);
      await waitFor(() => {
        expect(globalThis.fetch).toHaveBeenCalled();
      });
      expect(screen.getByText("Branch Manager")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /create booking/i })).toBeInTheDocument();
    });
  });

  describe("CreateShipmentWizard", () => {
    it("renders with zero axe violations, aria-current step, associated labels, and alert validation", async () => {
      const user = userEvent.setup();
      const { container } = render(<CreateShipmentWizard role="CUSTOMER" />);

      // Step 1 aria-current="step"
      const currentStep = container.querySelector('[aria-current="step"]');
      expect(currentStep).toHaveTextContent("Sender");

      // Validation error alert on empty submit
      await user.click(screen.getByRole("button", { name: /continue/i }));
      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent(/please fill in sender name/i);

      // Fill Step 1 using explicit labels
      await user.type(screen.getByLabelText(/sender phone number/i), "9822012345");
      await user.type(screen.getByLabelText(/sender full name/i), "Anil Joshi");
      await user.type(screen.getByLabelText(/pickup \/ sender address/i), "12 Karve Road");

      const axeStep1 = await axe(container);
      expect(axeStep1).toHaveNoViolations();

      await user.click(screen.getByRole("button", { name: /continue/i }));

      // Step 2 labels
      await user.type(screen.getByLabelText(/receiver name/i), "Meera Nair");
      await user.type(screen.getByLabelText(/receiver phone number/i), "9811098765");
      await user.type(screen.getByLabelText(/delivery address/i), "45 MG Road");
      await user.type(screen.getByLabelText(/destination city/i), "Delhi");
      await user.click(screen.getByRole("button", { name: /continue/i }));

      // Step 3 labels
      expect(screen.getByLabelText(/parcel category/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/weight \(kg\)/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/add insurance cover/i)).toBeInTheDocument();
      const axeStep3 = await axe(container);
      expect(axeStep3).toHaveNoViolations();

      await user.click(screen.getByRole("button", { name: /continue/i }));

      // Step 4 accessible service buttons
      const expressBtn = screen.getByRole("button", { name: /dtdc express/i });
      expect(expressBtn).toHaveAttribute("aria-pressed", "false");
      await user.click(expressBtn);
      expect(expressBtn).toHaveAttribute("aria-pressed", "true");

      const axeStep4 = await axe(container);
      expect(axeStep4).toHaveNoViolations();
    });
  });

  describe("AddressManager", () => {
    it("opens accessible dialog, closes on Escape, shows error alert on failed submit, and passes axe", async () => {
      const user = userEvent.setup();
      const { container } = render(<AddressManager customerId="cust-1" initialAddresses={[]} />);

      expect(screen.getByRole("heading", { level: 2, name: /saved customer addresses/i })).toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();

      await user.click(screen.getByRole("button", { name: /add address/i }));
      expect(screen.getByRole("dialog")).toBeInTheDocument();

      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: /add address/i }));
      expect(screen.getByRole("dialog")).toBeInTheDocument();

      (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: "Validation failed" }),
      });

      await user.type(screen.getByLabelText(/contact phone/i), "9822012345");
      await user.type(screen.getByLabelText(/full street address/i), "12 Karve Road");
      await user.click(screen.getByRole("button", { name: /save address/i }));

      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent(/validation failed/i);
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("CustomerNewPickupPage", () => {
    it("associates all labels, displays role=alert on submission failure, and passes axe", async () => {
      const user = userEvent.setup();
      const { container } = render(<CustomerNewPickupPage />);

      expect(screen.getByLabelText(/your name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/phone number/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/pickup address/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/city/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/pincode/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/preferred date/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/preferred time slot/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/additional remarks/i)).toBeInTheDocument();

      (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: "Pickup slot unavailable" }),
      });

      await user.type(screen.getByLabelText(/your name/i), "Anil Joshi");
      await user.type(screen.getByLabelText(/phone number/i), "9822012345");
      await user.type(screen.getByLabelText(/pickup address/i), "12 Karve Road");
      await user.click(screen.getByRole("button", { name: /submit pickup request/i }));

      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent(/pickup slot unavailable/i);
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
