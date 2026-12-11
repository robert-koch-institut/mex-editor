import type z from "zod";

/** Wrapper schemas that only decorate an inner schema and keep the editable shape. */
const WRAPPERS = new Set([
  "optional",
  "nullable",
  "default",
  "prefault",
  "readonly",
  "catch",
  "nonoptional",
]);

/** Return the innerType of the given zod-type. */
function innerOf(schema: z.ZodType): z.ZodType {
  return (schema.def as unknown as { innerType: z.ZodType }).innerType;
}

/**
 * Unwraps the given schema and ignores nullable, optional and transitiv wrappers. The result is flagged with information about whether the schema was optional or nullable.
 * @param schema The given schema to unwrap.
 * @returns The unwrapped schema including nullable and optional informations.
 */
export function unwrapDetailed(schema: z.ZodType) {
  let unwrapped: z.ZodType = schema;
  let optional = false;
  let nullable = false;

  while (WRAPPERS.has(unwrapped.def.type)) {
    if (unwrapped.def.type === "optional") optional = true;
    if (unwrapped.def.type === "nullable") nullable = true;
    unwrapped = innerOf(unwrapped);
  }

  return { schema: unwrapped, optional, nullable, nullish: optional || nullable };
}
