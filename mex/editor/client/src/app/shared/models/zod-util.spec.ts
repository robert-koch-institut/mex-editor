import { describe, expect, it } from "vitest";
import * as z from "zod";

import { LinkFormModelSchema, TextFormModelSchema } from "./index";
import { isSchemaValue, stripChecks, unwrapDetailed } from "./zod-util";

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

describe("stripChecks", () => {
  // The shape of a value is what decides whether it can stay after a schema change. Refinements
  // like a minimal length are not, an empty required field is still a value of the right shape.
  const cases: [string, z.ZodType, unknown][] = [
    ["string", z.string().min(3), ""],
    ["number", z.number().min(5), 1],
    ["nullable", z.string().min(3).nullable(), ""],
    ["object", z.object({ a: z.string().min(1) }), { a: "" }],
    ["array", z.array(z.string().min(1)), [""]],
    ["union", z.union([z.string().min(3), z.number().min(5)]), ""],
    [
      "union of objects in an array",
      z.array(z.union([LinkFormModelSchema, TextFormModelSchema])),
      [{ url: "", title: null, language: null }],
    ],
  ];

  it.each(cases)("ignores the refinements of a %s", (_name, schema, value) => {
    expect(schema.safeParse(value).success).toBe(false);
    expect(stripChecks(schema).safeParse(value).success).toBe(true);
  });

  it("keeps the types", () => {
    const schema = stripChecks(z.object({ a: z.string().min(1), b: z.array(z.number()) }));
    expect(schema.safeParse({ a: 1, b: [] }).success).toBe(false);
    expect(schema.safeParse({ a: "", b: ["x"] }).success).toBe(false);
  });

  it("keeps every member of a union", () => {
    const schema = stripChecks(z.union([z.string(), z.number()]));
    expect(schema.safeParse(1).success).toBe(true);
    expect(schema.safeParse(true).success).toBe(false);
  });
});

describe("isSchemaValue", () => {
  it("accepts null only for a nullable schema", () => {
    expect(isSchemaValue(z.string().nullable(), null)).toBe(true);
    expect(isSchemaValue(z.string(), null)).toBe(false);
  });

  it("accepts a value of the right shape that violates a refinement", () => {
    expect(isSchemaValue(z.object({ a: z.string().min(1) }), { a: "" })).toBe(true);
  });

  it("rejects a value of another shape", () => {
    const text = { value: "x", language: null };
    expect(isSchemaValue(LinkFormModelSchema, text)).toBe(false);
    expect(isSchemaValue(z.array(z.string()), text)).toBe(false);
    expect(isSchemaValue(z.union([LinkFormModelSchema, z.string()]), text)).toBe(false);
  });
});
