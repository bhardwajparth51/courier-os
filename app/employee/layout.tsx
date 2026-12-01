import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import Sidebar from "@/components/Sidebar";
import { isStaffRole } from "@/lib/services/rbac.service";

export default async function EmployeeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session) redirect("/login");
  if (!isStaffRole(session.user.role)) redirect("/login");

  return (
    <div className="app-shell">
      <Sidebar
        role={session.user.role}
        userName={session.user.name}
        userEmail={session.user.email}
      />
      <main id="main-content" className="main-content">
        {children}
      </main>
    </div>
  );
}
