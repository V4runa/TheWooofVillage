import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pickerOnKey, preselectedDogId, puppyPhotoUrl } from "../lib/visits/picker.ts";

const dogs = [
  { id: "pup-a", slug: "demo-pup-a" },
  { id: "pup-b", slug: "demo-pup-b" },
  { id: "pup-c", slug: "demo-pup-c" },
];

describe("puppy photo", () => {
  it("uses the cover, then the first image, then nothing", () => {
    assert.equal(
      puppyPhotoUrl({ cover_image_url: " /cover.jpg ", images: [{ url: "/other.jpg" }] }),
      "/cover.jpg"
    );
    assert.equal(puppyPhotoUrl({ cover_image_url: "  ", images: [{ url: "" }, { url: " /first.jpg " }] }), "/first.jpg");
    assert.equal(puppyPhotoUrl({ cover_image_url: null, images: [] }), null);
  });
});

describe("detail page preselection", () => {
  it("matches the slug or id from Book a visit", () => {
    assert.equal(preselectedDogId(dogs, "demo-pup-b"), "pup-b");
    assert.equal(preselectedDogId(dogs, "pup-c"), "pup-c");
    assert.equal(preselectedDogId(dogs, "missing"), null);
    assert.equal(preselectedDogId(dogs, null), null);
  });
});

describe("puppy picker keyboard", () => {
  const closed = { open: false, activeIndex: 0 };

  it("opens on arrow, enter, and space without selecting", () => {
    for (const key of ["ArrowDown", "Enter", " "]) {
      const result = pickerOnKey({ state: closed, key, count: 3, selectedIndex: 1 });
      assert.equal(result.handled, true);
      assert.equal(result.selectIndex, null);
      assert.deepEqual(result.state, { open: true, activeIndex: 1 });
    }
  });

  it("moves the highlight and selects it with enter", () => {
    const down = pickerOnKey({
      state: { open: true, activeIndex: 0 },
      key: "ArrowDown",
      count: 3,
      selectedIndex: 0,
    });
    assert.equal(down.state.activeIndex, 1);
    assert.equal(down.selectIndex, null);
    const chosen = pickerOnKey({ state: down.state, key: "Enter", count: 3, selectedIndex: 0 });
    assert.equal(chosen.selectIndex, 1);
    assert.equal(chosen.state.open, false);
    const space = pickerOnKey({ state: { open: true, activeIndex: 2 }, key: " ", count: 3, selectedIndex: 0 });
    assert.equal(space.selectIndex, 2);
  });

  it("does not move past the ends and escape closes without a choice", () => {
    const up = pickerOnKey({
      state: { open: true, activeIndex: 0 },
      key: "ArrowUp",
      count: 3,
      selectedIndex: 2,
    });
    assert.equal(up.state.activeIndex, 0);
    const end = pickerOnKey({ state: up.state, key: "End", count: 3, selectedIndex: 2 });
    assert.equal(end.state.activeIndex, 2);
    const home = pickerOnKey({ state: end.state, key: "Home", count: 3, selectedIndex: 2 });
    assert.equal(home.state.activeIndex, 0);
    const escaped = pickerOnKey({ state: { open: true, activeIndex: 2 }, key: "Escape", count: 3, selectedIndex: 0 });
    assert.equal(escaped.state.open, false);
    assert.equal(escaped.selectIndex, null);
  });
});
