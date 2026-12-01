import { ForgotPasswordForm } from "@/components/forms/ForgotPasswordForm";

export const dynamic = "force-dynamic";

export const metadata = { title: "Reset password" };

export default async function ForgotPasswordPage({ searchParams }) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token.slice(0, 256) : "";

  return <ForgotPasswordForm token={token} />;
}
