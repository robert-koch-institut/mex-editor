import z from "zod";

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
 * @returns The unwrapped schema including the source schema, nullable and optional informations.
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

  return { schema: unwrapped, source: schema, optional, nullable, nullish: optional || nullable };
}

function objectEntries(schema: z.ZodType): { key: string; schema: z.ZodType }[] {
  const shape = (schema as z.ZodObject).shape as Record<string, z.ZodType>;
  return Object.entries(shape).map(([key, child]) => ({ key, schema: child }));
}

/**
 * Creates an empty value for the given zod schema.
 * @param schema The schema to create an empty value for.
 * @param recursiveCall Function that gets called to run the recursion.
 * @returns The empty value for the given schema.
 */
export function createEmptyValue<T extends z.ZodType>(
  schema: T,
  recursiveCall: typeof createEmptyValue = createEmptyValue,
): z.infer<T> {
  return emptyValueOf(schema, recursiveCall) as z.infer<T>;
}

// eslint-disable-next-line complexity
function emptyValueOf(schema: z.ZodType, recurse: typeof createEmptyValue): unknown {
  if (schema instanceof z.ZodReadonly || schema instanceof z.ZodNonOptional) {
    return recurse(innerOf(schema), recurse);
  }
  if (schema instanceof z.ZodDefault || schema instanceof z.ZodPrefault) {
    const parsed = schema.safeParse(undefined);
    return parsed.success ? parsed.data : recurse(innerOf(schema), recurse);
  }

  if (schema instanceof z.ZodUnion) {
    return recurse(schema.options[0] as z.ZodType, recurse);
  }
  if (schema instanceof z.ZodObject) {
    return Object.fromEntries(
      objectEntries(schema).map(({ key, schema: child }) => [key, recurse(child, recurse)]),
    );
  }

  const primitive = [
    [z.ZodString, ""],
    [z.ZodNumber, NaN],
    [z.ZodBoolean, false],
    [z.ZodArray, []],
    [z.ZodNull, null],
    [z.ZodNullable, null],
  ] as const;
  for (const [type, value] of primitive) {
    if (schema instanceof type) return Array.isArray(value) ? [] : value;
  }

  if (schema instanceof z.ZodEnum) return schema.options[0];
  if (schema instanceof z.ZodLiteral) return schema.def.values[0];

  return undefined;
}
