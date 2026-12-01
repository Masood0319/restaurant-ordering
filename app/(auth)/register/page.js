import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { RegisterForm } from "@/components/forms/RegisterForm";
import { homeForRole } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Create account" };

export default async function RegisterPage({ searchParams }) {
  const [params, user] = await Promise.all([searchParams, getSession()]);
  if (user) redirect(homeForRole(user.role));

  return <RegisterForm nextPath={typeof params.next === "string" ? params.next : ""} />;
}
