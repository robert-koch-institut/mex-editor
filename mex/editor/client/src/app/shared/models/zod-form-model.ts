import z from "zod";

import { unwrapDetailed } from "../zod-util";
import { copyMexMeta } from "./zod-mex-meta";

// -----------------------------------------------------------------------------
// Type transformations
// -----------------------------------------------------------------------------

/**
 * Removes all supported wrapper types at the TypeScript level.
 */
type UnwrapFormModel<T extends z.core.$ZodType> =
  T extends z.ZodOptional<infer I extends z.core.$ZodType>
    ? UnwrapFormModel<I>
    : T extends z.ZodNullable<infer I extends z.core.$ZodType>
      ? UnwrapFormModel<I>
      : T extends z.ZodDefault<infer I extends z.core.$ZodType>
        ? UnwrapFormModel<I>
        : T extends z.ZodPrefault<infer I extends z.core.$ZodType>
          ? UnwrapFormModel<I>
          : T extends z.ZodReadonly<infer I extends z.core.$ZodType>
            ? UnwrapFormModel<I>
            : T extends z.ZodCatch<infer I extends z.core.$ZodType>
              ? UnwrapFormModel<I>
              : T extends z.ZodNonOptional<infer I extends z.core.$ZodType>
                ? UnwrapFormModel<I>
                : T;

/**
 * Checks whether a schema contains an optional wrapper.
 */
type HasOptionalWrapper<T extends z.core.$ZodType> = T extends z.ZodOptional
  ? true
  : T extends z.ZodNullable<infer I extends z.core.$ZodType>
    ? HasOptionalWrapper<I>
    : T extends z.ZodDefault<infer I extends z.core.$ZodType>
      ? HasOptionalWrapper<I>
      : T extends z.ZodPrefault<infer I extends z.core.$ZodType>
        ? HasOptionalWrapper<I>
        : T extends z.ZodReadonly<infer I extends z.core.$ZodType>
          ? HasOptionalWrapper<I>
          : T extends z.ZodCatch<infer I extends z.core.$ZodType>
            ? HasOptionalWrapper<I>
            : T extends z.ZodNonOptional<infer I extends z.core.$ZodType>
              ? HasOptionalWrapper<I>
              : false;

/**
 * Checks whether a schema contains a nullable wrapper.
 */
type HasNullableWrapper<T extends z.core.$ZodType> = T extends z.ZodNullable
  ? true
  : T extends z.ZodOptional<infer I extends z.core.$ZodType>
    ? HasNullableWrapper<I>
    : T extends z.ZodDefault<infer I extends z.core.$ZodType>
      ? HasNullableWrapper<I>
      : T extends z.ZodPrefault<infer I extends z.core.$ZodType>
        ? HasNullableWrapper<I>
        : T extends z.ZodReadonly<infer I extends z.core.$ZodType>
          ? HasNullableWrapper<I>
          : T extends z.ZodCatch<infer I extends z.core.$ZodType>
            ? HasNullableWrapper<I>
            : T extends z.ZodNonOptional<infer I extends z.core.$ZodType>
              ? HasNullableWrapper<I>
              : false;

/**
 * Checks whether a schema contains wrappers other than optional and nullable.
 */
type HasOtherWrapper<T extends z.core.$ZodType> =
  T extends z.ZodOptional<infer I extends z.core.$ZodType>
    ? HasOtherWrapper<I>
    : T extends z.ZodNullable<infer I extends z.core.$ZodType>
      ? HasOtherWrapper<I>
      : T extends z.ZodDefault<z.core.$ZodType>
        ? true
        : T extends z.ZodPrefault<z.core.$ZodType>
          ? true
          : T extends z.ZodReadonly<z.core.$ZodType>
            ? true
            : T extends z.ZodCatch<z.core.$ZodType>
              ? true
              : T extends z.ZodNonOptional<z.core.$ZodType>
                ? true
                : false;

/**
 * Recursively transforms objects and arrays at the type level.
 */
type FormModelRecursiveCore<T extends z.core.$ZodType> =
  UnwrapFormModel<T> extends infer U extends z.core.$ZodType
    ? U extends z.ZodObject<
        infer Shape extends z.core.$ZodShape,
        infer Config extends z.core.$ZodObjectConfig
      >
      ? z.ZodObject<
          {
            [K in keyof Shape]: FormModelResult<Shape[K]>;
          },
          Config
        >
      : U extends z.ZodArray<infer Element extends z.core.$ZodType>
        ? z.ZodArray<FormModelResult<Element>>
        : U
    : never;

/**
 * Recursively maps a schema to its form model equivalent.
 */
export type FormModelResult<T extends z.core.$ZodType> =
  HasOptionalWrapper<T> extends true
    ? z.ZodNullable<FormModelRecursiveCore<UnwrapFormModel<T>>>
    : HasNullableWrapper<T> extends true
      ? z.ZodNullable<FormModelRecursiveCore<UnwrapFormModel<T>>>
      : HasOtherWrapper<T> extends true
        ? T
        : FormModelRecursiveCore<T>;

/**
 * Recursively transforms a schema into its form model equivalent.
 */
function transformFormModel(
  schema: z.ZodType,
  overrides: { replace: z.ZodType; with: z.ZodType }[],
): z.ZodType {
  const { unwrapped, optional, nullable } = unwrapDetailed(schema);

  // Optional or nullable: unwrap, recursively transform and add exactly
  // one nullable wrapper.
  if (optional || nullable) {
    return copyMexMeta(transformFormModelCore(unwrapped, overrides).nullable(), schema);
  }

  // Preserve other wrappers (default, prefault, readonly, catch, nonoptional).
  if (unwrapped !== schema) {
    return schema;
  }

  return transformFormModelCore(schema, overrides);
}

/**
 * Recursively transforms objects and arrays.
 */
function transformFormModelCore(
  schema: z.ZodType,
  overrides: { replace: z.ZodType; with: z.ZodType }[],
): z.ZodType {
  const foundOverride = overrides.find((x) => x.replace === schema);
  if (foundOverride) {
    return copyMexMeta(foundOverride.with, schema);
  }
  if (schema instanceof z.ZodObject) {
    const shape = Object.fromEntries(
      Object.entries(schema.shape).map(([key, field]) => [
        key,
        transformFormModel(field as z.ZodType, overrides),
      ]),
    );

    // Clone the original definition to preserve checks and configuration.
    return copyMexMeta(
      schema.clone({
        ...schema.def,
        shape,
      } as never),
      schema,
    );
  }

  if (schema instanceof z.ZodArray) {
    const element = transformFormModel(schema.element as z.ZodType, overrides);

    // Clone the original definition to preserve array checks.
    return copyMexMeta(
      schema.clone({
        ...schema.def,
        element,
      } as never),
      schema,
    );
  }

  // Primitive and unsupported schema types remain unchanged.
  return schema;
}

/**
 * Creates a recursive form model schema.
 *
 * Objects and arrays are processed recursively.
 * Optional fields become nullable fields.
 * Existing nullable fields remain nullable.
 *
 * @param schema The schema to create a form model schema from.
 * @returns The created recursive form model schema.
 */
export function formModel<T extends z.ZodType>(
  schema: T,
  overrides: { replace: z.ZodType; with: z.ZodType }[] = [],
): FormModelResult<T> {
  return transformFormModel(schema, overrides) as FormModelResult<T>;
}
