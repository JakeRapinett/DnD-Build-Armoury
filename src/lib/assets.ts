/** Resolve a site-root-relative asset path (art/x.webp, pdfs/x.pdf) against the Vite base. */
export function assetUrl(path: string, base: string = import.meta.env.BASE_URL): string {
  const b = base.endsWith('/') ? base : `${base}/`;
  return b + path.replace(/^\/+/, '');
}
