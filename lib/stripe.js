import { ApiError } from "./api.js";
import { appBaseUrl } from "./urls.js";

const STRIPE_API = "https://api.stripe.com/v1";

export function isStripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

function secretKey() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new ApiError(
      503,
      "Online card payments are not configured on this deployment."
    );
  }
  return key;
}

async function stripeFetch(path, options = {}) {
  const response = await fetch(`${STRIPE_API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${secretKey()}`,
      ...(options.headers || {}),
    },
    cache: "no-store",
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    console.error("[stripe] request failed:", response.status, payload?.error?.message);
    throw new ApiError(
      502,
      "The payment provider could not process this request. Please try again."
    );
  }

  return payload;
}

export async function createStripeCheckoutSession({ order, customer, request }) {
  const base = appBaseUrl(request);

  const body = new URLSearchParams();
  body.set("mode", "payment");
  body.set(
    "success_url",
    `${base}/checkout/success?order=${order._id}&session_id={CHECKOUT_SESSION_ID}`
  );
  body.set("cancel_url", `${base}/checkout?payment=cancelled`);
  body.set("customer_email", customer.email);
  body.set("client_reference_id", String(order._id));
  body.set("metadata[orderId]", String(order._id));
  body.set("metadata[orderNumber]", order.orderNumber);
  body.set("payment_intent_data[metadata][orderId]", String(order._id));
  body.set("line_items[0][quantity]", "1");
  body.set("line_items[0][price_data][currency]", "usd");
  body.set(
    "line_items[0][price_data][unit_amount]",
    String(Math.round(Number(order.totalAmount) * 100))
  );
  body.set(
    "line_items[0][price_data][product_data][name]",
    `Saffron Table order ${order.orderNumber}`
  );

  return stripeFetch("/checkout/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
}

export async function retrieveStripeSession(sessionId) {
  return stripeFetch(`/checkout/sessions/${encodeURIComponent(sessionId)}`);
}
