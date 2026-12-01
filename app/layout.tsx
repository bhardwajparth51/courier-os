import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CourierOS — DTDC Franchise Management",
  description:
    "Franchise Operations Management System for DTDC courier franchises. Manage bookings, tracking, employees, and analytics.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
