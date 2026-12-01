export class ClientApiError extends Error {
  constructor(message, { status, fields } = {}) {
    super(message);
    this.name = "ClientApiError";
    this.status = status;
    this.fields = fields || null;
  }
}

export async function apiFetch(url, options = {}) {
  const { body, headers, ...rest } = options;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  let response;
  try {
    response = await fetch(url, {
      ...rest,
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...(headers || {}),
      },
      body,
      cache: "no-store",
    });
  } catch {
    throw new ClientApiError(
      "We could not reach the server. Check your connection and try again.",
      { status: 0 }
    );
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok || payload?.ok === false) {
    throw new ClientApiError(
      payload?.error?.message || "Something went wrong. Please try again.",
      { status: response.status, fields: payload?.error?.fields }
    );
  }

  return payload?.data ?? payload;
}

export function errorMessage(error) {
  return error?.message || "Something went wrong. Please try again.";
}
