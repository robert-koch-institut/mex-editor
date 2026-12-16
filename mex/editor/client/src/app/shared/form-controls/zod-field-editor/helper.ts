import z from "zod";

import { unwrapDetailed } from "../../models/zod-util";

// import { createEmptyValue } from "../../models/zod-util";

/**
 * docs
 * @param schema docs
 * @returns docs
 */
export function stripChecks<T extends z.ZodType>(schema: T): z.ZodType {
  // Zod v3 & v4: Recreate primitives without their `checks` array
  if (schema instanceof z.ZodString) return z.string();
  if (schema instanceof z.ZodNumber) return z.number();
  if (schema instanceof z.ZodBoolean) return z.boolean();
  if (schema instanceof z.ZodDate) return z.date();

  // Unwrap modifiers
  if (schema instanceof z.ZodOptional) return stripChecks(schema.unwrap() as z.ZodType).optional();
  if (schema instanceof z.ZodNullable) return stripChecks(schema.unwrap() as z.ZodType).nullable();
  if (schema instanceof z.ZodDefault) return stripChecks(schema.def.innerType as z.ZodType);

  // Recurse into Arrays
  if (schema instanceof z.ZodArray) {
    return z.array(stripChecks(schema.element as z.ZodType));
  }

  // Recurse into Objects (also strips object-level .refine() / .strict())
  if (schema instanceof z.ZodObject) {
    const newShape: Record<string, z.ZodType> = {};
    for (const [key, val] of Object.entries(schema.shape)) {
      newShape[key] = stripChecks(val as z.ZodType);
    }
    return z.object(newShape);
  }

  // Unwrap ZodEffects (.refine / .transform / .superRefine in Zod v3)
  if ("innerType" in schema.def) {
    return stripChecks(schema.def.innerType as z.ZodType);
  }

  return schema;
}

/**
 * checkIfValueMatchesObjectShape API documentation.
 */
export function checkIfValueMatchesObjectShape(schema: z.ZodType, value: unknown) {
  if (unwrapDetailed(schema).nullable && value === null) {
    console.log("RETURN TRUE");
    return true;
  }
  const strippedSchema = stripChecks(schema);
  const parseResult = strippedSchema.safeParse(value).success;
  // console.log("PARSE RESULT", schema, createEmptyValue(schema), value, parseResult);
  return parseResult;
}

/**
 * copyTracking API documentation.
 */
export function copyTracking(
  source: Record<PropertyKey, unknown>,
  target: Record<PropertyKey, unknown>,
) {
  for (const sym of Object.getOwnPropertySymbols(source)) {
    target[sym] = source[sym];
  }
}
