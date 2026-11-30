/**
 * Community banks may embed images from any server, which then learns who opened which
 * question. Their answers show such images only after a click; official banks and the user's
 * own content load them directly.
 */

/** Host of an image that would be fetched from another site, or null (same site, data:, blob:). */
export function externalImageHost(src: string, origin: string): string | null {
  let url: URL
  try {
    url = new URL(src, origin)
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  return url.origin === new URL(origin).origin ? null : url.host
}
