export function appBaseUrl(request) {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured) return configured.replace(/\/+$/, "");
  if (request?.url) return new URL(request.url).origin;
  return "http://localhost:3000";
}
