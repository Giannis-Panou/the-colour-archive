/*
 * Tests for a project's cover: the chosen one, the random one, and what happens when it's removed.
 */

import { beforeEach, describe, expect, it } from "vitest";
import type { Project } from "../types";
import { allImages, imagesOf, projectCover, resetCoverPicks } from "./projects";

const photo = (id: string) => ({ id, image: `data:image/png;base64,${id}`, caption: id, addedAt: "2026-12-01T00:00:00.000Z" });
const project = (extra: Partial<Project> = {}): Project => ({
  id: "p1", name: "Legion", notes: "", recipeIds: [], mixIds: [], createdAt: "2026-11-01T00:00:00.000Z",
  photos: [photo("a"), photo("b"), photo("c")], ...extra,
});

beforeEach(() => resetCoverPicks());

describe("a project's cover", () => {
  it("is the chosen image, from either list", () => {
    expect(projectCover(project({ coverPhotoId: "b" }))?.id).toBe("b");
    expect(projectCover(project({ references: [photo("ref")], coverPhotoId: "ref" }))?.id).toBe("ref");
  });

  it("with none chosen, is a random progress photo that stays put for the visit", () => {
    const first = projectCover(project(), () => 0.99);
    expect(first?.id).toBe("c");
    // A different roll doesn't change it: the pick is kept.
    expect(projectCover(project(), () => 0)?.id).toBe("c");
    resetCoverPicks();
    expect(projectCover(project(), () => 0)?.id).toBe("a");
  });

  it("falls back to random when the chosen image is gone, and to a reference when there are no photos", () => {
    expect(["a", "b", "c"]).toContain(projectCover(project({ coverPhotoId: "deleted" }))?.id);
    expect(projectCover(project({ photos: [], references: [photo("ref")] }))?.id).toBe("ref");
    expect(projectCover(project({ photos: [] }))).toBeUndefined();
  });

  it("re-picks when the remembered random photo has been removed", () => {
    expect(projectCover(project(), () => 0)?.id).toBe("a");
    expect(projectCover(project({ photos: [photo("b"), photo("c")] }), () => 0)?.id).toBe("b");
  });
});

describe("a project's image lists", () => {
  it("keeps progress photos and references apart, and treats missing references as none", () => {
    const withRefs = project({ references: [photo("ref")] });
    expect(imagesOf(withRefs, "progress").map((item) => item.id)).toEqual(["a", "b", "c"]);
    expect(imagesOf(withRefs, "reference").map((item) => item.id)).toEqual(["ref"]);
    expect(imagesOf(project(), "reference")).toEqual([]);
    expect(allImages(withRefs).map((item) => item.id)).toEqual(["a", "b", "c", "ref"]);
  });
});
