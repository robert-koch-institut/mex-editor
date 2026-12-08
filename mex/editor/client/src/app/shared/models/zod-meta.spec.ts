import { describe, expect, it } from "vitest";
import * as z from "zod";

import { copyMexMeta, isRecommended, mexMeta, recommended } from "./zod-meta";

describe("mexMeta", () => {
  it("sets the meta on a new schema and leaves the original untouched", () => {
    const source = z.string();
    const result = mexMeta(source, { title: "Name", description: "Der Name" });

    expect(result).not.toBe(source);
    expect(result.meta()).toEqual({ title: "Name", description: "Der Name" });
    expect(source.meta()).toBeUndefined();
  });

  it("returns the same schema if the given meta is empty", () => {
    const source = z.string().meta({ title: "Name" });

    expect(mexMeta(source, {})).toBe(source);
  });

  it("keeps existing meta values and overrides the given ones", () => {
    const source = z.string().meta({ title: "Alt", description: "Beschreibung" });
    const result = mexMeta(source, { title: "Neu", recommended: true });

    expect(result.meta()).toEqual({
      title: "Neu",
      description: "Beschreibung",
      recommended: true,
    });
  });

  it("does not change the validation behavior", () => {
    const result = mexMeta(z.string().min(2), { title: "Name" });

    expect(result.safeParse("ab").success).toBe(true);
    expect(result.safeParse("a").success).toBe(false);
  });
});

describe("copyMexMeta", () => {
  it("copies the meta from one schema to another", () => {
    const from = z.string().meta({ title: "Titel", recommended: true, referenceTypes: ["A"] });
    const result = copyMexMeta(z.number(), from);

    expect(result.meta()).toEqual({ title: "Titel", recommended: true, referenceTypes: ["A"] });
  });

  it("returns the target schema unchanged if the source has no meta", () => {
    const to = z.number();

    expect(copyMexMeta(to, z.string())).toBe(to);
  });

  it("keeps meta of the target that is not part of the source", () => {
    const to = z.number().meta({ description: "Ziel", title: "Ziel-Titel" });
    const from = z.string().meta({ title: "Quell-Titel" });

    expect(copyMexMeta(to, from).meta()).toEqual({
      description: "Ziel",
      title: "Quell-Titel",
    });
  });
});

describe("recommended / isRecommended", () => {
  it("marks a schema as recommended without mutating the original", () => {
    const source = z.string();
    const result = recommended(source);

    expect(isRecommended(result)).toBe(true);
    expect(isRecommended(source)).toBe(false);
  });

  it("keeps existing meta", () => {
    const result = recommended(z.string().meta({ title: "Name" }));

    expect(result.meta()).toEqual({ title: "Name", recommended: true });
  });

  it("returns false for schemas without meta or with recommended false", () => {
    expect(isRecommended(z.string())).toBe(false);
    expect(isRecommended(z.string().meta({ title: "Name" }))).toBe(false);
    expect(isRecommended(z.string().meta({ recommended: false }))).toBe(false);
  });
});
