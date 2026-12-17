import z from "zod";

import { unwrapDetailed } from "../../models/zod-util";

// import { createEmptyValue } from "../../models/zod-util";

function stripPrimitive(schema: z.ZodType): z.ZodType | undefined {
  if (schema instanceof z.ZodString) return z.string();
  if (schema instanceof z.ZodNumber) return z.number();
  if (schema instanceof z.ZodBoolean) return z.boolean();
  if (schema instanceof z.ZodDate) return z.date();
  return undefined;
}

/**
 * docs
 * @param schema docs
 * @returns docs
 */
export function stripChecks<T extends z.ZodType>(schema: T): z.ZodType {
  // Zod v3 & v4: Recreate primitives without their `checks` array
  const primitive = stripPrimitive(schema);
  if (primitive) return primitive;

  // Unwrap modifiers
  if (schema instanceof z.ZodOptional) return stripChecks(schema.unwrap() as z.ZodType).optional();
  if (schema instanceof z.ZodNullable) return stripChecks(schema.unwrap() as z.ZodType).nullable();
  if (schema instanceof z.ZodDefault) return stripChecks(schema.def.innerType as z.ZodType);

  // Recurse into Arrays
  if (schema instanceof z.ZodArray) {
    return z.array(stripChecks(schema.element as z.ZodType));
  }

  // Recurse into Unions
  // if (schema instanceof z.ZodUnion) {
  //   return z.union(
  //     (schema.options as z.ZodType[]).map((option) => stripChecks(option)) as [
  //       z.ZodType,
  //       z.ZodType,
  //       ...z.ZodType[],
  //     ],
  //   );
  // }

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
    return true;
  }
  const strippedSchema = stripChecks(schema);
  return strippedSchema.safeParse(value).success;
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
