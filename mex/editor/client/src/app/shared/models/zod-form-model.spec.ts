import { describe, expect, expectTypeOf, it } from "vitest";
import * as z from "zod";

import { formModelSchema, formModelSchemaDeep } from "./zod-form-model";
import { recommended } from "./zod-meta";

describe("formModelSchema", () => {
  it("replaces optional fields by nullable fields", () => {
    const model = formModelSchema(z.object({ name: z.string().optional() }));

    expect(model.shape.name).toBeInstanceOf(z.ZodNullable);
    expect(model.safeParse({ name: null }).success).toBe(true);
    expect(model.safeParse({ name: "a" }).success).toBe(true);
    expect(model.safeParse({}).success).toBe(false);
    expect(model.safeParse({ name: undefined }).success).toBe(false);
  });

  it("keeps nullable fields nullable without double wrapping", () => {
    const model = formModelSchema(
      z.object({ a: z.string().nullable(), b: z.string().optional().nullable() }),
    );

    for (const field of [model.shape.a, model.shape.b]) {
      expect(field).toBeInstanceOf(z.ZodNullable);
      expect((field as z.ZodNullable).unwrap()).toBeInstanceOf(z.ZodString);
    }
    expect(model.safeParse({ a: null, b: null }).success).toBe(true);
    expect(model.safeParse({ a: null }).success).toBe(false);
  });

  it("keeps required fields untouched", () => {
    const name = z.string().min(2);
    const model = formModelSchema(z.object({ name }));

    expect(model.shape.name).toBe(name);
    expect(model.safeParse({ name: null }).success).toBe(false);
    expect(model.safeParse({ name: "a" }).success).toBe(false);
  });

  it("keeps other wrappers such as default", () => {
    const model = formModelSchema(z.object({ count: z.number().default(1).optional() }));
    const field = model.shape.count as z.ZodNullable;

    expect(field).toBeInstanceOf(z.ZodNullable);
    expect(field.unwrap()).toBeInstanceOf(z.ZodDefault);
  });

  it("keeps validations of the inner schema", () => {
    const model = formModelSchema(z.object({ name: z.string().min(2).optional() }));

    expect(model.safeParse({ name: "a" }).success).toBe(false);
    expect(model.safeParse({ name: "ab" }).success).toBe(true);
  });

  it("copies the mex meta to the new nullable field", () => {
    const model = formModelSchema(
      z.object({
        name: recommended(
          z.string().meta({ title: "Name", description: "Beschreibung" }),
        ).optional(),
      }),
    );

    expect(model.shape.name.meta()).toEqual({
      title: "Name",
      description: "Beschreibung",
      recommended: true,
    });
  });

  it("copies the mex meta of the object schema itself", () => {
    const model = formModelSchema(
      z
        .object({ name: z.string().optional() })
        .meta({ title: "Objekt", description: "Beschreibung" }),
    );

    expect(model.meta()).toEqual({ title: "Objekt", description: "Beschreibung" });
  });

  it("only converts top-level fields", () => {
    const model = formModelSchema(z.object({ nested: z.object({ a: z.string().optional() }) }));

    expect(model.safeParse({ nested: {} }).success).toBe(true);
    expect(model.safeParse({ nested: { a: null } }).success).toBe(false);
  });

  it("does not mutate the original schema", () => {
    const schema = z.object({ name: z.string().optional() });
    formModelSchema(schema);

    expect(schema.safeParse({}).success).toBe(true);
    expect(schema.shape.name).toBeInstanceOf(z.ZodOptional);
  });

  it("removes undefined from the inferred type", () => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const model = formModelSchema(
      z.object({ name: z.string(), age: z.number().optional(), tag: z.string().nullable() }),
    );

    expectTypeOf<z.infer<typeof model>>().toEqualTypeOf<{
      name: string;
      age: number | null;
      tag: string | null;
    }>();
  });
});

// eslint-disable-next-line max-lines-per-function
describe("formModelSchemaDeep", () => {
  it("replaces optional fields in nested objects", () => {
    const model = formModelSchemaDeep(z.object({ nested: z.object({ a: z.string().optional() }) }));

    expect(model.safeParse({ nested: { a: null } }).success).toBe(true);
    expect(model.safeParse({ nested: {} }).success).toBe(false);
  });

  it("converts optional objects to nullable objects and converts their content", () => {
    const model = formModelSchemaDeep(
      z.object({ nested: z.object({ a: z.string().optional() }).optional() }),
    );

    expect(model.safeParse({ nested: null }).success).toBe(true);
    expect(model.safeParse({ nested: { a: null } }).success).toBe(true);
    expect(model.safeParse({ nested: {} }).success).toBe(false);
    expect(model.safeParse({}).success).toBe(false);
  });

  it("converts the elements of arrays", () => {
    const model = formModelSchemaDeep(
      z.object({
        objects: z.array(z.object({ a: z.string().optional() })),
        strings: z.array(z.string().optional()),
      }),
    );

    expect(model.safeParse({ objects: [{ a: null }], strings: [null, "a"] }).success).toBe(true);
    expect(model.safeParse({ objects: [{}], strings: [] }).success).toBe(false);
    expect(model.safeParse({ objects: [], strings: [undefined] }).success).toBe(false);
  });

  it("keeps the array checks", () => {
    const model = formModelSchemaDeep(
      z.object({
        items: z
          .array(z.object({ a: z.string().optional() }))
          .min(2)
          .max(3),
      }),
    );
    const item = { a: null };

    expect(model.safeParse({ items: [item] }).success).toBe(false);
    expect(model.safeParse({ items: [item, item] }).success).toBe(true);
    expect(model.safeParse({ items: [item, item, item, item] }).success).toBe(false);
  });

  it("converts the options of unions", () => {
    const model = formModelSchemaDeep(
      z.object({
        value: z.union([z.object({ a: z.string().optional() }), z.string().optional()]),
      }),
    );

    expect(model.safeParse({ value: { a: null } }).success).toBe(true);
    expect(model.safeParse({ value: null }).success).toBe(true);
    expect(model.safeParse({ value: "x" }).success).toBe(true);
    expect(model.safeParse({ value: {} }).success).toBe(false);
    expect(model.safeParse({ value: undefined }).success).toBe(false);
  });

  it("copies the mex meta of the object schema itself", () => {
    const model = formModelSchemaDeep(
      z
        .object({ name: z.string().optional() })
        .meta({ title: "Objekt", description: "Beschreibung" }),
    );

    expect(model.meta()).toEqual({ title: "Objekt", description: "Beschreibung" });
  });

  it("does not double wrap nullable fields", () => {
    const model = formModelSchemaDeep(z.object({ a: z.string().optional().nullable() }));
    const field = model.shape.a as z.ZodNullable;

    expect(field.unwrap()).toBeInstanceOf(z.ZodString);
  });

  it("copies the mex meta on every level", () => {
    const model = formModelSchemaDeep(
      z.object({
        object: z
          .object({ inner: z.string().meta({ title: "Inner" }).optional() })
          .meta({ title: "Object" })
          .optional(),
        array: z.array(z.string().meta({ title: "Element" }).optional()).meta({ title: "Array" }),
        plain: recommended(z.string()),
      }),
    );

    const object = model.shape.object as z.ZodNullable<z.ZodObject>;
    const array = model.shape.array as z.ZodArray;

    expect(object.meta()).toEqual({ title: "Object" });
    expect((object.unwrap().shape["inner"] as z.ZodType).meta()).toEqual({ title: "Inner" });
    expect(array.meta()).toEqual({ title: "Array" });
    expect((array.element as z.ZodType).meta()).toEqual({ title: "Element" });
    expect(model.shape.plain.meta()).toEqual({ recommended: true });
  });

  it("does not mutate the original schema", () => {
    const schema = z.object({ nested: z.object({ a: z.string().optional() }) });
    formModelSchemaDeep(schema);

    expect(schema.safeParse({ nested: {} }).success).toBe(true);
  });

  it("removes undefined from the inferred type on every level", () => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const model = formModelSchemaDeep(
      z.object({
        nested: z.object({ a: z.string().optional() }).optional(),
        list: z.array(z.object({ b: z.number().optional() })),
      }),
    );

    expectTypeOf<z.infer<typeof model>>().toEqualTypeOf<{
      nested: { a: string | null } | null;
      list: { b: number | null }[];
    }>();
  });
});
