import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { getSession } from "@/lib/auth";
import { ChangePasswordForm } from "@/components/forms/ChangePasswordForm";

export const dynamic = "force-dynamic";

export const metadata = { title: "Change password" };

export default async function AccountPasswordPage() {
  const user = await getSession();
  if (!user) redirect("/login?next=/account/password");

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream-50/60 px-4 py-12">
      <div className="w-full max-w-xl">
        <Link href="/" className="text-xs font-medium text-charcoal-400 hover:text-burgundy-700">
          ← Saffron Table
        </Link>

        <div className="card mt-4 overflow-hidden">
          <div className="border-b border-charcoal-100 bg-white px-6 py-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <ShieldAlert className="h-5 w-5" />
            </span>
            <h1 className="mt-4 font-display text-2xl">
              {user.mustChangePassword ? "Set a new password to continue" : "Change your password"}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-charcoal-500">
              {user.mustChangePassword
                ? "Your account was created with a temporary password. Choose a private password before opening the workspace."
                : `Signed in as ${user.email}.`}
            </p>
          </div>

          <div className="p-6">
            <ChangePasswordForm role={user.role} forced={user.mustChangePassword} />
          </div>

          {!user.mustChangePassword ? (
            <div className="border-t border-charcoal-100 bg-cream-50/60 px-6 py-3.5">
              <Link href="/" className="text-xs text-charcoal-400 hover:text-burgundy-700">
                Return to the website
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
