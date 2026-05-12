const BRI_SITE_ORIGIN = "https://billofrightsinstitute.org";

/** Absolute URL for a BRI resource ref (handles site-relative `uri` values). */
export function briResourceHref(uri: string): string {
  if (/^https?:\/\//i.test(uri)) return uri;
  return `${BRI_SITE_ORIGIN}${uri.startsWith("/") ? "" : "/"}${uri}`;
}
