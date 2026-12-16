import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  nextPuppyCardIndex,
  preselectedDogId,
  puppyCardGridClass,
  puppyPhotoUrl,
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
});

describe("detail page preselection", () => {
  it("matches the slug or id from Book a visit", () => {
    assert.equal(preselectedDogId(dogs, "demo-pup-b"), "pup-b");
    assert.equal(preselectedDogId(dogs, "pup-c"), "pup-c");
    assert.equal(preselectedDogId(dogs, "missing"), null);
    assert.equal(preselectedDogId(dogs, null), null);
  });
});

describe("puppy photo cards", () => {
  it("keeps two puppies side by side and uses three columns only when there are more", () => {
    assert.match(puppyCardGridClass(2), /grid-cols-2/);
    assert.doesNotMatch(puppyCardGridClass(2), /sm:grid-cols-3/);
    assert.match(puppyCardGridClass(1), /grid-cols-2/);
    assert.match(puppyCardGridClass(3), /grid-cols-2/);
    assert.match(puppyCardGridClass(3), /sm:grid-cols-3/);
  });

  it("moves like a radio group and wraps at the ends", () => {
    assert.deepEqual(nextPuppyCardIndex({ key: "ArrowRight", count: 3, index: 0 }), { index: 1, handled: true });
    assert.deepEqual(nextPuppyCardIndex({ key: "ArrowDown", count: 3, index: 2 }), { index: 0, handled: true });
    assert.deepEqual(nextPuppyCardIndex({ key: "ArrowLeft", count: 3, index: 0 }), { index: 2, handled: true });
    assert.deepEqual(nextPuppyCardIndex({ key: "ArrowUp", count: 2, index: 0 }), { index: 1, handled: true });
    assert.deepEqual(nextPuppyCardIndex({ key: "Home", count: 3, index: 2 }), { index: 0, handled: true });
    assert.deepEqual(nextPuppyCardIndex({ key: "End", count: 3, index: 0 }), { index: 2, handled: true });
    assert.equal(nextPuppyCardIndex({ key: "Enter", count: 3, index: 1 }).handled, false);
    assert.equal(nextPuppyCardIndex({ key: "ArrowRight", count: 0, index: 0 }).handled, false);
  });
});
