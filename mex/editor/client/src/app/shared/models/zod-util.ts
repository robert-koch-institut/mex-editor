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

function stripPrimitive(schema: z.ZodType): z.ZodType | undefined {
  if (schema instanceof z.ZodString) return z.string();
  if (schema instanceof z.ZodNumber) return z.number();
  if (schema instanceof z.ZodBoolean) return z.boolean();
  if (schema instanceof z.ZodDate) return z.date();
  return undefined;
}

/**
 * Removes all checks from the given schema but keeps its shape.
 * @param schema The schema to remove the checks from.
 * @returns The new schema containing no checks, but have same shape as the input schema.
 */
export function stripChecks<T extends z.ZodType>(schema: T): z.ZodType {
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
  if (schema instanceof z.ZodUnion) {
    return z.union(
      (schema.options as z.ZodType[]).map((option) => stripChecks(option)) as [
        z.ZodType,
        z.ZodType,
        ...z.ZodType[],
      ],
    );
  }

  // Recurse into Objects (also strips object-level .refine() / .strict())
  if (schema instanceof z.ZodObject) {
    const newShape: Record<string, z.ZodType> = {};
    for (const [key, val] of Object.entries(schema.shape)) {
      newShape[key] = stripChecks(val as z.ZodType);
    }
    return z.object(newShape);
  }

  // Unwrap ZodEffects (.refine / .transform / .superRefine)
  if ("innerType" in schema.def) {
    return stripChecks(schema.def.innerType as z.ZodType);
  }

  return schema;
}

/**
 * Checks if given value is matching the shape of given schema.
 * Note: All checks of given schema are skipped. This method only compares the shape/structur.
 * @param schema The schema the value is checked against.
 * @param value The value that is compared with against the schema.
 * @returns True if the given value shape/structure matching given schema (without checks); otherwise false.
 */
export function isSchemaValue(schema: z.ZodType, value: unknown) {
  if (unwrapDetailed(schema).nullable && value === null) {
    return true;
  }
  return stripChecks(schema).safeParse(value).success;
}
