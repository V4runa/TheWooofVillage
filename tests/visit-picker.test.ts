import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pickerOnKey, preselectedDogId, puppyPhotoUrl, puppyTraitLine } from "../lib/visits/picker.ts";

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

  it("shows only traits that are already on the puppy", () => {
    assert.equal(puppyTraitLine({ breed: " Mix ", color: "", sex: "Female" }), "Mix · Female");
    assert.equal(puppyTraitLine({ breed: "  ", color: null, sex: null }), null);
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

describe("puppy dropdown keyboard", () => {
  const closed = { open: false, activeIndex: 0 };

  it("opens on arrow, enter, and space without selecting", () => {
    for (const key of ["ArrowDown", "Enter", " "]) {
      const result = pickerOnKey({ state: closed, key, count: 8, selectedIndex: 4 });
      assert.equal(result.handled, true);
      assert.equal(result.selectIndex, null);
      assert.deepEqual(result.state, { open: true, activeIndex: 4 });
    }
  });

  it("moves inside a long list and selects with enter or space", () => {
    const down = pickerOnKey({
      state: { open: true, activeIndex: 0 },
      key: "ArrowDown",
      count: 8,
      selectedIndex: 0,
    });
    assert.equal(down.state.activeIndex, 1);
    assert.equal(down.selectIndex, null);
    const chosen = pickerOnKey({ state: down.state, key: "Enter", count: 8, selectedIndex: 0 });
    assert.equal(chosen.selectIndex, 1);
    assert.equal(chosen.state.open, false);
    const space = pickerOnKey({ state: { open: true, activeIndex: 6 }, key: " ", count: 8, selectedIndex: 0 });
    assert.equal(space.selectIndex, 6);
  });

  it("stops at the ends, jumps with home and end, and escape closes without a choice", () => {
    const up = pickerOnKey({
      state: { open: true, activeIndex: 0 },
      key: "ArrowUp",
      count: 8,
      selectedIndex: 3,
    });
    assert.equal(up.state.activeIndex, 0);
    const end = pickerOnKey({ state: up.state, key: "End", count: 8, selectedIndex: 3 });
    assert.equal(end.state.activeIndex, 7);
    const down = pickerOnKey({ state: end.state, key: "ArrowDown", count: 8, selectedIndex: 3 });
    assert.equal(down.state.activeIndex, 7);
    const home = pickerOnKey({ state: down.state, key: "Home", count: 8, selectedIndex: 3 });
    assert.equal(home.state.activeIndex, 0);
    const escaped = pickerOnKey({ state: { open: true, activeIndex: 5 }, key: "Escape", count: 8, selectedIndex: 1 });
    assert.equal(escaped.state.open, false);
    assert.equal(escaped.selectIndex, null);
  });
});
