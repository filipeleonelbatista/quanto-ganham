/** Public site origin for metadata / Open Graph (set in production). */
export function getSiteUrl(): URL {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";
  try {
    return new URL(raw.endsWith("/") ? raw : `${raw}/`);
  } catch {
    return new URL("http://localhost:3000/");
  }
}
