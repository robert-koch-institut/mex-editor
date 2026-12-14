import { describe, expect, it } from "vitest";
import * as z from "zod";

import { unwrapDetailed } from "./zod-util";

describe("unwrapDetailed", () => {
  it("returns a plain schema unchanged with all flags false", () => {
    const schema = z.string();
    const result = unwrapDetailed(schema);

    expect(result.schema).toBe(schema);
    expect(result.source).toBe(schema);
    expect(result).toMatchObject({ optional: false, nullable: false, nullish: false });
  });

  it("unwraps optional", () => {
    const inner = z.string().min(2);
    const source = inner.optional();
    const result = unwrapDetailed(source);

    expect(result.schema).toBe(inner);
    expect(result.source).toBe(source);
    expect(result).toMatchObject({ optional: true, nullable: false, nullish: true });
  });

  it("unwraps nullable", () => {
    const inner = z.number();
    const result = unwrapDetailed(inner.nullable());

    expect(result.schema).toBe(inner);
    expect(result).toMatchObject({ optional: false, nullable: true, nullish: true });
  });

  it.each([
    ["optional(nullable)", () => z.string().nullable().optional()],
    ["nullable(optional)", () => z.string().optional().nullable()],
  ])("flags both optional and nullable for %s", (_name, create) => {
    const result = unwrapDetailed(create());

    expect(result.schema).toBeInstanceOf(z.ZodString);
    expect(result).toMatchObject({ optional: true, nullable: true, nullish: true });
  });

  it("unwraps repeated wrappers", () => {
    const inner = z.boolean();
    const result = unwrapDetailed(inner.optional().nullable().optional());

    expect(result.schema).toBe(inner);
  });

  it("returns the inner schema with its meta, not the wrapper meta", () => {
    const source = z.string().meta({ title: "Name" }).optional();

    expect(unwrapDetailed(source).source.meta()).toBeUndefined();
    expect(unwrapDetailed(source).schema.meta()).toEqual({ title: "Name" });
  });
});
