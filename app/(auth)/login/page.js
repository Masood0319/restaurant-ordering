import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LoginForm } from "@/components/forms/LoginForm";
import { homeForRole } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Sign in" };

const DEMO_ACCOUNTS = [
  { role: "Admin", email: "admin@saffrontable.com", password: "Admin@12345" },
  { role: "Staff", email: "staff@saffrontable.com", password: "Staff@12345" },
  { role: "Customer", email: "priya@example.com", password: "Customer@12345" },
];

export default async function LoginPage({ searchParams }) {
  const [params, user] = await Promise.all([searchParams, getSession()]);
  const nextPath = typeof params.next === "string" ? params.next : "";

  if (user) {
    redirect(user.mustChangePassword ? "/account/password" : homeForRole(user.role));
  }

  return (
    <LoginForm
      nextPath={nextPath}
      demoAccounts={process.env.NODE_ENV === "production" ? [] : DEMO_ACCOUNTS}
    />
  );
}
