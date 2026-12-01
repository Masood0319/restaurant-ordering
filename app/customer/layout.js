import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { homeForRole } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CustomerLayout({ children }) {
  const user = await getSession();
  if (!user) redirect("/login?next=/customer/dashboard");
  if (user.mustChangePassword) redirect("/account/password");
  if (user.role !== "customer") redirect(homeForRole(user.role));

  return <DashboardShell user={user}>{children}</DashboardShell>;
}
