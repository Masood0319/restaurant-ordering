"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/client";

export function VerifyPayment({ orderId, sessionId }) {
  const router = useRouter();
  const [state, setState] = useState("verifying");
  const [message, setMessage] = useState("Confirming your payment with the provider…");

  useEffect(() => {
    let active = true;

    apiFetch(
      `/api/payments/verify?orderId=${encodeURIComponent(orderId)}&session_id=${encodeURIComponent(
        sessionId
      )}`
    )
      .then((data) => {
        if (!active) return;
        if (data.paid) {
          setState("paid");
          setMessage("Payment confirmed. Your order is with the kitchen.");
          router.refresh();
        } else {
          setState("unpaid");
          setMessage(
            "The provider has not confirmed this payment yet. If you completed payment, refresh in a moment."
          );
        }
      })
      .catch((error) => {
        if (!active) return;
        setState("failed");
        setMessage(error.message);
      });

    return () => {
      active = false;
    };
  }, [orderId, sessionId, router]);

  const Icon = state === "paid" ? ShieldCheck : state === "verifying" ? Loader2 : ShieldAlert;

  return (
    <div
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
        state === "paid"
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : state === "failed"
            ? "border-red-200 bg-red-50 text-red-700"
            : "border-amber-200 bg-amber-50 text-amber-800"
      }`}
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${state === "verifying" ? "animate-spin" : ""}`} />
      <span>{message}</span>
    </div>
  );
}
