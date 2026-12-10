// Brand logos for the six brands in the built-in paint list (public/brands/). They're the brands' own
// trademarks, shown only to identify each brand; see THIRD_PARTY_NOTICES.md.

/** The picture for each way a brand's name may be written. */
const LOGOS: Record<string, string> = {
  "the army painter": "the-army-painter",
  "army painter": "the-army-painter",
  "citadel": "citadel",
  "citadel colour": "citadel",
  "games workshop": "citadel",
  "gw": "citadel",
  "vallejo": "vallejo",
  "ak interactive": "ak-interactive",
  "ak": "ak-interactive",
  "scale75": "scale75",
  "scale 75": "scale75",
  "pro acryl": "pro-acryl",
  "monument": "pro-acryl",
  "monument hobbies": "pro-acryl",
};

/** Where a brand's logo is, or null when there isn't one. */
const brandLogoFile = (brand: string): string | null => {
  const slug = LOGOS[brand.trim().toLowerCase().replace(/\s+/g, " ")];
  return slug ? `/brands/${slug}.png` : null;
};

/**
 * A brand's logo on a white panel, so every logo reads well in light and dark mode. Brands without a
 * logo get their first letter instead. Decorative: the brand's name is always shown next to it.
 */
export function BrandLogo({ brand, size = "small" }: { brand: string; size?: "small" | "large" | "cover" }) {
  const file = brandLogoFile(brand);
  return (
    <span className={`brand-logo ${size} ${file ? "" : "initial"}`} aria-hidden="true">
      {file ? <img src={file} alt="" loading="lazy" /> : <span>{(brand.trim()[0] || "?").toUpperCase()}</span>}
    </span>
  );
}
