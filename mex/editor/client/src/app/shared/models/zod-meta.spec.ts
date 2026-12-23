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

  it("returns the same schema if there is neither existing nor new meta", () => {
    const source = z.string();

    expect(mexMeta(source, {})).toBe(source);
  });

  it("keeps the existing meta if the given meta is empty", () => {
    const source = z.string().meta({ title: "Name" });

    expect(mexMeta(source, {}).meta()).toEqual({ title: "Name" });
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

  it("supports referenceTypes", () => {
    expect(mexMeta(z.string(), { referenceTypes: ["ContactPoint", "Person"] }).meta()).toEqual({
      referenceTypes: ["ContactPoint", "Person"],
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
    const from = z
      .string()
      .meta({ title: "Titel", recommended: true, referenceTypes: ["ContactPoint"] });
    const result = copyMexMeta(z.number(), from);

    expect(result.meta()).toEqual({
      title: "Titel",
      recommended: true,
      referenceTypes: ["ContactPoint"],
    });
  });

  it("returns the target schema unchanged if neither schema has meta", () => {
    const to = z.number();

    expect(copyMexMeta(to, z.string())).toBe(to);
  });

  it("keeps the meta of the target if the source has none", () => {
    const to = z.number().meta({ title: "Ziel" });

    expect(copyMexMeta(to, z.string()).meta()).toEqual({ title: "Ziel" });
  });

  it("keeps meta of the target that is not part of the source and prefers the source values", () => {
    const to = z.number().meta({ description: "Ziel", title: "Ziel-Titel" });
    const from = z.string().meta({ title: "Quell-Titel" });

    expect(copyMexMeta(to, from).meta()).toEqual({
      description: "Ziel",
      title: "Quell-Titel",
    });
  });

  it("returns the type of the target schema", () => {
    const result = copyMexMeta(z.number(), z.string().meta({ title: "Titel" }));

    expect(result).toBeInstanceOf(z.ZodNumber);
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

  it("returns false for schemas without meta or without recommended", () => {
    expect(isRecommended(z.string())).toBe(false);
    expect(isRecommended(z.string().meta({ title: "Name" }))).toBe(false);
    expect(isRecommended(z.string().meta({ recommended: false }))).toBe(false);
  });
});
