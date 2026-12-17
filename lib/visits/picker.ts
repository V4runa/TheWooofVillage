/**
 * Visit puppy carousel decisions that do not need the browser.
 * The form uses these so keyboard movement and arrow state can be tested alone.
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

/** Only traits already on the public puppy record. Empty fields are left out. */
export function puppyTraitLine(dog: {
  breed?: string | null;
  color?: string | null;
  sex?: string | null;
}): string | null {
  const parts = [dog.breed, dog.color, dog.sex]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(" · ") : null;
}

export function preselectedDogId(
  dogs: { id: string; slug?: string | null }[],
  preset: string | null
): string | null {
  if (!preset) return null;
  const match = dogs.find((dog) => dog.slug === preset || dog.id === preset);
  return match?.id ?? null;
}

/** Arrow keys stop at the ends so the carousel does not wrap a large litter. */
export function nextPuppyCardIndex(args: {
  key: string;
  count: number;
  index: number;
}): { index: number; handled: boolean } {
  const { key, count, index } = args;
  if (count <= 0) return { index, handled: false };
  const current = index >= 0 && index < count ? index : 0;
  if (key === "ArrowRight" || key === "ArrowDown") {
    return { index: Math.min(count - 1, current + 1), handled: true };
  }
  if (key === "ArrowLeft" || key === "ArrowUp") {
    return { index: Math.max(0, current - 1), handled: true };
  }
  if (key === "Home") return { index: 0, handled: true };
  if (key === "End") return { index: count - 1, handled: true };
  return { index: current, handled: false };
}

/** Prev/next stay quiet when every card already fits in the row. */
export function carouselArrowState(args: {
  scrollLeft: number;
  clientWidth: number;
  scrollWidth: number;
  tolerance?: number;
}): { scrollable: boolean; canPrev: boolean; canNext: boolean } {
  const tolerance = args.tolerance ?? 2;
  const scrollable = args.scrollWidth > args.clientWidth + tolerance;
  if (!scrollable) return { scrollable: false, canPrev: false, canNext: false };
  return {
    scrollable: true,
    canPrev: args.scrollLeft > tolerance,
    canNext: args.scrollLeft + args.clientWidth < args.scrollWidth - tolerance,
  };
}
