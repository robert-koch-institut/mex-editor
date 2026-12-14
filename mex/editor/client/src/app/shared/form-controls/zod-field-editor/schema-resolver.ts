import type { Field } from "@angular/forms/signals";
import z from "zod";
import { $ZodCheckRegex } from "zod/v4/core";

import type { LinkFormModel, TextFormModel } from "../../models";
import { LinkFormModelSchema, TextFormModelSchema } from "../../models";
import type { ReferenceItem } from "../../models/create-item";
import { type DatePrecision, getPrecision } from "../../models/date-precision";
import { unwrapDetailed } from "../../models/zod-util";
import type { MaybeNull } from "../nullable-form-value-control";
import type { MaybeArray } from "./zod-enum-field-editor/zod-enum-field-editor";

type UnwrappedSchema = ReturnType<typeof unwrapDetailed>;

const allSchemaResolvers = [
  resolveReferenceSchema,
  resolveEnumSchema,
  resolveDateSchema,
  resolveNumberSchema,
  resolveStringSchema,
  resolveTextSchema,
  resolveLinkSchema,
  resolveArraySchema,
  resolveObjectSchema,
  resolveUnionSchema,
];

/**
 * Resolves the given schema using @see allSchemaResolvers
 * @param schema The schema to resolve.
 * @returns The resolved schema.
 */
export function resolveSchema<T extends z.ZodType>(schema: T, field: Field<z.infer<T>>) {
  const unwrapped = unwrapDetailed(schema);
  for (const resolver of allSchemaResolvers) {
    const resolved = resolver(unwrapped, field);
    if (resolved) {
      return resolved;
    }
  }
  return { $type: "unknown" as const, schema };
}

function resolveEnumSchema(unwrapped: UnwrappedSchema, field: Field<unknown>) {
  if (unwrapped.schema instanceof z.ZodEnum) {
    return {
      $type: "enum" as const,
      multiple: false,
      nullable: unwrapped.nullable,
      schema: unwrapped.schema,
      field: field as Field<MaybeNull<MaybeArray<z.infer<z.ZodEnum>>>>,
    };
  }
  if (unwrapped.schema instanceof z.ZodArray) {
    const unwrappedElement = unwrapDetailed(unwrapped.schema.element as z.ZodType);
    if (unwrappedElement.schema instanceof z.ZodEnum) {
      return {
        $type: "enum" as const,
        multiple: true,
        nullable: unwrapped.nullable,
        schema: unwrappedElement.schema,
        field: field as Field<MaybeNull<MaybeArray<z.infer<z.ZodEnum>>>>,
      };
    }
  }
  return null;
}
function resolveReferenceSchema(unwrapped: UnwrappedSchema, field: Field<unknown>) {
  const referenceTypes =
    unwrapped.source.meta()?.referenceTypes ?? unwrapped.schema.meta()?.referenceTypes;
  if (referenceTypes) {
    return {
      $type: "reference" as const,
      multiple: unwrapped.schema instanceof z.ZodArray,
      nullable: unwrapped.nullable,
      allowedReferences: referenceTypes,
      field: field as Field<MaybeNull<MaybeArray<ReferenceItem[]>>>,
    };
  }
  return null;
}
function resolveDateSchema(unwrapped: UnwrappedSchema, field: Field<unknown>) {
  if (unwrapped.schema instanceof z.ZodUnion) {
    const allowedPrecisions = datePrecisionsOfUnion(unwrapped.schema);
    if (allowedPrecisions) {
      return {
        $type: "date" as const,
        nullable: unwrapped.nullable,
        allowedPrecisions,
        field: field as Field<MaybeNull<string>>,
      };
    }
  }
  return null;
}
function resolveNumberSchema(unwrapped: UnwrappedSchema, field: Field<unknown>) {
  if (unwrapped.schema instanceof z.ZodNumber) {
    return {
      $type: "number" as const,
      nullable: unwrapped.nullable,
      field: field as Field<MaybeNull<number>>,
    };
  }
  return null;
}
function resolveStringSchema(unwrapped: UnwrappedSchema, field: Field<unknown>) {
  if (unwrapped.schema instanceof z.ZodString) {
    return {
      $type: "string" as const,
      nullable: unwrapped.nullable,
      field: field as Field<MaybeNull<string>>,
    };
  }
  return null;
}
function resolveObjectSchema(unwrapped: UnwrappedSchema, field: Field<unknown>) {
  if (unwrapped.schema instanceof z.ZodObject) {
    return {
      $type: "object" as const,
      nullable: unwrapped.nullable,
      schema: unwrapped.schema,
      field: field as Field<MaybeNull<z.infer<z.ZodObject>>>,
    };
  }
  return null;
}
function resolveArraySchema(unwrapped: UnwrappedSchema, field: Field<unknown>) {
  if (unwrapped.schema instanceof z.ZodArray) {
    const elementSchema = unwrapped.schema.element as z.ZodType;
    return {
      $type: "array" as const,
      nullable: unwrapped.nullable,
      elementSchema,
      elementNullable: unwrapDetailed(elementSchema).nullable,
      field: field as Field<MaybeNull<unknown[]>>,
    };
  }
  return null;
}
function resolveUnionSchema(unwrapped: UnwrappedSchema, field: Field<unknown>) {
  if (unwrapped.schema instanceof z.ZodUnion) {
    return {
      $type: "union" as const,
      nullable: unwrapped.nullable,
      schema: unwrapped.schema,
      field: field as Field<MaybeNull<unknown>>,
    };
  }
  return null;
}
function resolveTextSchema(unwrapped: UnwrappedSchema, field: Field<unknown>) {
  if (
    unwrapped.schema instanceof z.ZodObject &&
    areSchemasEqual(unwrapped.schema, TextFormModelSchema)
  ) {
    return {
      $type: "text" as const,
      nullable: unwrapped.nullable,
      field: field as Field<MaybeNull<TextFormModel>>,
    };
  }
  return null;
}
function resolveLinkSchema(unwrapped: UnwrappedSchema, field: Field<unknown>) {
  if (
    unwrapped.schema instanceof z.ZodObject &&
    areSchemasEqual(unwrapped.schema, LinkFormModelSchema)
  ) {
    return {
      $type: "link" as const,
      nullable: unwrapped.nullable,
      field: field as Field<MaybeNull<LinkFormModel>>,
    };
  }
  return null;
}

function areSchemasEqual(left: z.ZodType, right: z.ZodType) {
  return JSON.stringify(z.toJSONSchema(left)) === JSON.stringify(z.toJSONSchema(right));
}

function getZodRegExString<T>(value: T): string | null {
  return (
    (value instanceof z.ZodString &&
      value.def.checks?.length === 1 &&
      value.def.checks[0] instanceof $ZodCheckRegex &&
      value.def.checks[0]._zod.def.pattern.source) ||
    null
  );
}

/**
 * Returns the precisions of a union, if ALL options are date strings.
 */
function datePrecisionsOfUnion(schema: z.ZodUnion): DatePrecision[] | null {
  const precisions: DatePrecision[] = [];
  for (const option of schema.options) {
    const regEx = getZodRegExString(option);
    const precision = regEx ? getPrecision(regEx) : undefined;
    if (!precision) return null;

    precisions.push(precision);
  }
  return precisions;
}
