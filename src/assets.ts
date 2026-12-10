// Resolves a bundled file ("products/diamond-110.webp", "ff-icon.png") to a URL.
// Files live in public/ and the site is served from a sub-path on GitHub Pages,
// so the URL stays relative.
export function assetUrl(path: string): string {
  return `./${path}`;
}
