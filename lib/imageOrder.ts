/** The order of a product's pictures, as the admin arranges them by dragging. The first one is the main picture. */

interface Placed {
  id: string;
  displayOrder?: number;
}

/** The pictures in the arranged order, each carrying its new place. */
export function arrangeImages<T extends Placed>(
  stored: T[],
  arranged: Array<{ id: string }>,
): Array<T & { displayOrder: number }> {
  const byId = new Map(stored.map((image) => [image.id, image]));
  return arranged.flatMap(({ id }, place) => {
    const image = byId.get(id);
    return image ? [{ ...image, displayOrder: place }] : [];
  });
}

/** What has to be saved: only the pictures whose stored place differs from the arranged one. */
export function imageOrderChanges(
  stored: Placed[],
  arranged: Array<{ id: string }>,
): Array<{ id: string; displayOrder: number }> {
  const places = new Map(stored.map((image) => [image.id, image.displayOrder]));
  return arrangeImages(stored, arranged)
    .filter((image) => places.get(image.id) !== image.displayOrder)
    .map(({ id, displayOrder }) => ({ id, displayOrder }));
}
