import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  carouselArrowState,
  nextPuppyCardIndex,
  preselectedDogId,
  puppyPhotoUrl,
  puppyTraitLine,
} from "../lib/visits/picker.ts";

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

describe("puppy carousel", () => {
  it("moves across the row and stops at the ends", () => {
    assert.deepEqual(nextPuppyCardIndex({ key: "ArrowRight", count: 8, index: 0 }), { index: 1, handled: true });
    assert.deepEqual(nextPuppyCardIndex({ key: "ArrowDown", count: 8, index: 7 }), { index: 7, handled: true });
    assert.deepEqual(nextPuppyCardIndex({ key: "ArrowLeft", count: 8, index: 0 }), { index: 0, handled: true });
    assert.deepEqual(nextPuppyCardIndex({ key: "ArrowUp", count: 8, index: 3 }), { index: 2, handled: true });
    assert.deepEqual(nextPuppyCardIndex({ key: "Home", count: 8, index: 5 }), { index: 0, handled: true });
    assert.deepEqual(nextPuppyCardIndex({ key: "End", count: 8, index: 1 }), { index: 7, handled: true });
    assert.equal(nextPuppyCardIndex({ key: "Enter", count: 8, index: 1 }).handled, false);
    assert.equal(nextPuppyCardIndex({ key: "ArrowRight", count: 0, index: 0 }).handled, false);
  });

  it("hides arrow travel when the row fits, and disables the end that is already showing", () => {
    assert.deepEqual(carouselArrowState({ scrollLeft: 0, clientWidth: 600, scrollWidth: 400 }), {
      scrollable: false,
      canPrev: false,
      canNext: false,
    });
    assert.deepEqual(carouselArrowState({ scrollLeft: 0, clientWidth: 400, scrollWidth: 1200 }), {
      scrollable: true,
      canPrev: false,
      canNext: true,
    });
    assert.deepEqual(carouselArrowState({ scrollLeft: 200, clientWidth: 400, scrollWidth: 1200 }), {
      scrollable: true,
      canPrev: true,
      canNext: true,
    });
    assert.deepEqual(carouselArrowState({ scrollLeft: 800, clientWidth: 400, scrollWidth: 1200 }), {
      scrollable: true,
      canPrev: true,
      canNext: false,
    });
  });
});
