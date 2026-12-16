/**
 * Visit puppy menu decisions that do not need the browser.
 * The form uses these so keyboard behavior can be tested on its own.
 */

export type PuppyPhotoSource = {
  cover_image_url?: string | null;
  images?: { url?: string | null }[] | null;
};

export type PickerState = {
  open: boolean;
  activeIndex: number;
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

const OPEN_KEYS = new Set(["ArrowDown", "ArrowUp", "Enter", " ", "Home", "End"]);

export function pickerOnKey(args: {
  state: PickerState;
  key: string;
  count: number;
  selectedIndex: number;
}): { state: PickerState; selectIndex: number | null; handled: boolean } {
  const { state, key, count, selectedIndex } = args;
  const keep = { state, selectIndex: null as number | null, handled: false };
  if (count <= 0) return keep;

  const selected = selectedIndex >= 0 && selectedIndex < count ? selectedIndex : 0;

  if (key === "Escape") {
    if (!state.open) return keep;
    return { state: { ...state, open: false }, selectIndex: null, handled: true };
  }

  if (!state.open) {
    if (!OPEN_KEYS.has(key)) return keep;
    const activeIndex = key === "End" ? count - 1 : key === "Home" ? 0 : selected;
    return { state: { open: true, activeIndex }, selectIndex: null, handled: true };
  }

  if (key === "ArrowDown") {
    return {
      state: { open: true, activeIndex: Math.min(count - 1, state.activeIndex + 1) },
      selectIndex: null,
      handled: true,
    };
  }
  if (key === "ArrowUp") {
    return {
      state: { open: true, activeIndex: Math.max(0, state.activeIndex - 1) },
      selectIndex: null,
      handled: true,
    };
  }
  if (key === "Home") {
    return { state: { open: true, activeIndex: 0 }, selectIndex: null, handled: true };
  }
  if (key === "End") {
    return { state: { open: true, activeIndex: count - 1 }, selectIndex: null, handled: true };
  }
  if (key === "Enter" || key === " ") {
    const index = Math.min(count - 1, Math.max(0, state.activeIndex));
    return { state: { open: false, activeIndex: index }, selectIndex: index, handled: true };
  }
  return keep;
}
