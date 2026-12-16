/**
 * Puppy card decisions that do not need the browser.
 * The visit form uses these so selection and layout can be tested on their own.
 */

export type PuppyPhotoSource = {
  cover_image_url?: string | null;
  images?: { url?: string | null }[] | null;
};

export function puppyPhotoUrl(dog: PuppyPhotoSource): string | null {
  const cover = dog.cover_image_url?.trim();
  if (cover) return cover;
  const first = dog.images?.find((image) => image?.url?.trim());
  return first?.url?.trim() || null;
}

export function preselectedDogId(
  dogs: { id: string; slug?: string | null }[],
  preset: string | null
): string | null {
  if (!preset) return null;
  const match = dogs.find((dog) => dog.slug === preset || dog.id === preset);
  return match?.id ?? null;
}

/** Two columns on a phone. Two puppies stay paired; three or more use three columns on a wider screen. */
export function puppyCardGridClass(count: number): string {
  if (count <= 2) return "grid grid-cols-2 gap-2 sm:gap-3";
  return "grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3";
}

/** Radio-group movement: arrows wrap, Home and End jump. */
export function nextPuppyCardIndex(args: {
  key: string;
  count: number;
  index: number;
}): { index: number; handled: boolean } {
  const { key, count, index } = args;
  if (count <= 0) return { index, handled: false };
  const current = index >= 0 && index < count ? index : 0;
  if (key === "ArrowRight" || key === "ArrowDown") {
    return { index: (current + 1) % count, handled: true };
  }
  if (key === "ArrowLeft" || key === "ArrowUp") {
    return { index: (current - 1 + count) % count, handled: true };
  }
  if (key === "Home") return { index: 0, handled: true };
  if (key === "End") return { index: count - 1, handled: true };
  return { index: current, handled: false };
}
