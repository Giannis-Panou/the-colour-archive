/** The address of each thing that has its own page, so every link to it agrees. */

/** A mix's page. */
export const mixPath = (id: string) => `/mixes/${id}`;

/** A recipe's page. */
export const recipePath = (id: string) => `/recipes/${id}`;

/** A paint is known by its brand and name, which may be any text, so they travel in the query. */
export function paintPath(paint: { brand: string; name: string }) {
  const query = new URLSearchParams();
  if (paint.brand.trim()) query.set("brand", paint.brand.trim());
  query.set("name", paint.name.trim());
  return `/paints/paint?${query}`;
}
