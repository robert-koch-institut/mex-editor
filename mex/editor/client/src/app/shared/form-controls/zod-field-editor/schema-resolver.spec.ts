import type { Field } from "@angular/forms/signals";
import { describe, expect, it } from "vitest";
import z from "zod";

import { resolveSchema } from "./schema-resolver";

const field = {} as Field<unknown>;
const resolve = (schema: z.ZodType) => resolveSchema(schema, field);

// eslint-disable-next-line max-lines-per-function
describe("resolveSchema", () => {
  describe("simple types", () => {
    it.each([
      ["string", z.string()],
      ["number", z.number()],
    ])("resolves %s", ($type, schema) => {
      const result = resolve(schema);

      expect(result).toMatchObject({ $type, nullable: false });
      expect(result).toHaveProperty("field", field);
    });

    it("resolves a string that has a regex check which is no date pattern", () => {
      expect(resolve(z.string().regex(/^abc$/))).toMatchObject({ $type: "string" });
    });

    it("returns unknown including the schema for unsupported types", () => {
      const schema = z.boolean();

      expect(resolve(schema)).toEqual({ $type: "unknown", schema });
    });
  });

  describe("nullable", () => {
    it.each([
      ["nullable", z.string().nullable(), true],
      ["optional", z.string().optional(), false],
      ["optional and nullable", z.string().optional().nullable(), true],
      ["required", z.string(), false],
    ])("sets nullable for %s schemas", (_name, schema, nullable) => {
      expect(resolve(schema)).toMatchObject({ $type: "string", nullable });
    });
  });

  describe("enum", () => {
    it("resolves a single enum", () => {
      const schema = z.enum(["a", "b"]);

      expect(resolve(schema)).toMatchObject({ $type: "enum", multiple: false, schema });
    });

    it("resolves an array of enums as multiple enum with the element schema", () => {
      const element = z.enum(["a", "b"]);
      const result = resolve(z.array(element));

      expect(result).toMatchObject({ $type: "enum", multiple: true, nullable: false });
      expect((result as { schema: unknown }).schema).toBe(element);
    });

    it("resolves arrays of optional enum elements and a nullable array", () => {
      const element = z.enum(["a", "b"]);
      const result = resolve(z.array(element.optional()).nullable());

      expect(result).toMatchObject({ $type: "enum", multiple: true, nullable: true });
      expect((result as { schema: unknown }).schema).toBe(element);
    });

    it("does not resolve arrays of other types as enum", () => {
      expect(resolve(z.array(z.string()))).toMatchObject({ $type: "array" });
    });
  });

  describe("reference", () => {
    it("resolves a schema with referenceTypes meta", () => {
      const result = resolve(z.string().meta({ referenceTypes: ["Person", "ContactPoint"] }));

      expect(result).toMatchObject({
        $type: "reference",
        multiple: false,
        nullable: false,
        allowedReferences: ["Person", "ContactPoint"],
      });
    });

    it("resolves arrays as multiple references", () => {
      const result = resolve(z.array(z.string()).meta({ referenceTypes: ["Person"] }));

      expect(result).toMatchObject({ $type: "reference", multiple: true });
    });

    it("finds the meta on the inner schema of optional and nullable wrappers", () => {
      const result = resolve(
        z
          .string()
          .meta({ referenceTypes: ["Person"] })
          .optional()
          .nullable(),
      );

      expect(result).toMatchObject({
        $type: "reference",
        nullable: true,
        allowedReferences: ["Person"],
      });
    });

    it("finds the meta on the outer wrapper", () => {
      const result = resolve(
        z
          .string()
          .optional()
          .meta({ referenceTypes: ["Person"] }),
      );

      expect(result).toMatchObject({ $type: "reference", allowedReferences: ["Person"] });
    });

    it("takes precedence over other types", () => {
      expect(resolve(z.enum(["a"]).meta({ referenceTypes: ["ContactPoint"] }))).toMatchObject({
        $type: "reference",
      });
      expect(resolve(z.number().meta({ referenceTypes: ["ContactPoint"] }))).toMatchObject({
        $type: "reference",
      });
    });
  });

  describe("array, object and union", () => {
    it("resolves an array with its element schema", () => {
      const element = z.string();
      const result = resolve(z.array(element));

      expect(result).toMatchObject({ $type: "array", nullable: false });
      expect((result as { elementSchema: unknown }).elementSchema).toBe(element);
    });

    it("resolves an object with its schema", () => {
      const schema = z.object({ a: z.string() });

      expect(resolve(schema)).toMatchObject({ $type: "object", nullable: false, schema });
    });

    it("resolves a union with its schema", () => {
      const schema = z.union([z.string(), z.number()]);

      expect(resolve(schema)).toMatchObject({ $type: "union", nullable: false, schema });
    });

    it("resolves a nullable union", () => {
      expect(resolve(z.union([z.string(), z.number()]).nullable())).toMatchObject({
        $type: "union",
        nullable: true,
      });
    });

    it("does not resolve a union of regex strings that are no date patterns as date", () => {
      const schema = z.union([z.string().regex(/^a$/), z.string().regex(/^b$/)]);

      expect(resolve(schema)).toMatchObject({ $type: "union" });
    });
  });
});
