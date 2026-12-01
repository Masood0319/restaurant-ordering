import { ZodError } from "zod";

export class ApiError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.extra = extra;
  }
}

export function ok(data, status = 200) {
  return Response.json({ ok: true, data }, { status });
}

export function errorResponse(error) {
  if (error instanceof ApiError) {
    return Response.json(
      { ok: false, error: { message: error.message, ...error.extra } },
      { status: error.status }
    );
  }

  if (error instanceof ZodError) {
    return Response.json(
      {
        ok: false,
        error: {
          message: "Please correct the highlighted fields.",
          fields: error.flatten().fieldErrors,
        },
      },
      { status: 422 }
    );
  }

  if (error?.name === "ValidationError" && error.errors) {
    const fields = {};
    for (const [key, value] of Object.entries(error.errors)) {
      fields[key] = [value.message];
    }
    return Response.json(
      { ok: false, error: { message: "Validation failed.", fields } },
      { status: 422 }
    );
  }

  if (error?.code === 11000) {
    return Response.json(
      { ok: false, error: { message: "That record already exists." } },
      { status: 409 }
    );
  }

  if (error?.name === "CastError") {
    return Response.json(
      { ok: false, error: { message: "The requested record could not be found." } },
      { status: 404 }
    );
  }

  console.error("[api] unhandled error:", error);
  return Response.json(
    { ok: false, error: { message: "Something went wrong on our side. Please try again." } },
    { status: 500 }
  );
}

/** Wrap a route handler so every thrown error becomes a consistent JSON response. */
export function route(handler) {
  return async function wrapped(request, context) {
    try {
      return await handler(request, context);
    } catch (error) {
      return errorResponse(error);
    }
  };
}

export async function parseJson(request) {
  try {
    return await request.json();
  } catch {
    throw new ApiError(400, "The request body must be valid JSON.");
  }
}

export async function parseWith(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ApiError(422, "Please correct the highlighted fields.", {
      fields: result.error.flatten().fieldErrors,
    });
  }
  return result.data;
}

/**
 * Defense-in-depth CSRF protection for cookie-authenticated mutations.
 * Browsers send Origin on cross-site writes; we reject any mismatch.
 */
export function assertSameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return;
  const host = request.headers.get("host");
  try {
    const url = new URL(origin);
    if (!host || url.host !== host) {
      throw new ApiError(403, "Cross-origin requests are not allowed.");
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(403, "Invalid request origin.");
  }
}

export function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "unknown";
}

export function parsePagination(searchParams, { defaultLimit = 12, maxLimit = 60 } = {}) {
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number(searchParams.get("limit")) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}
