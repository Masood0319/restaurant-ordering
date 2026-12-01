import { requireUser } from "@/lib/auth";
import { ApiError, assertSameOrigin, ok, route } from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { isCloudinaryConfigured, uploadImageBuffer } from "@/lib/cloudinary";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export const POST = route(async (request) => {
  assertSameOrigin(request);
  const user = await requireUser(["admin"]);
  enforceRateLimit(`upload:${user.id}`, { limit: 30, windowMs: 60 * 60 * 1000 });

  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      "Image uploads are not configured. Add Cloudinary credentials or paste an image URL instead."
    );
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");

  if (!file || typeof file === "string") {
    throw new ApiError(422, "Choose an image file to upload.");
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new ApiError(422, "Upload a JPG, PNG, WebP or AVIF image.");
  }
  if (file.size > MAX_BYTES) {
    throw new ApiError(422, "Images must be smaller than 5 MB.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    const result = await uploadImageBuffer(buffer, { folder: "saffron-table/menu" });
    return ok({ url: result.url, publicId: result.publicId });
  } catch (error) {
    console.error("[upload] Cloudinary failed:", error.message);
    throw new ApiError(502, "The image could not be uploaded. Please try again.");
  }
});
