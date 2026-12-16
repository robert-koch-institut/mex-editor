import * as z from "zod";

import { copyMexMeta, mexMeta } from "./zod-meta";

type Core<T> =
  T extends z.ZodOptional<infer U> ? Core<U> : T extends z.ZodNullable<infer U> ? Core<U> : T;

type FormModelField<T> = T extends z.ZodOptional | z.ZodNullable ? z.ZodNullable<Core<T>> : T;

/**
 * Schema for form models ensures no undefined value types on top-level fields.
 */
export type FormModelSchema<T extends z.ZodObject> =
  T extends z.ZodObject<infer Shape extends z.core.$ZodShape>
    ? z.ZodObject<{ [K in keyof Shape]: FormModelField<Shape[K]> }>
    : never;

/**
 * Removes only optional and nullable wrappers and reports whether the schema was optional or
 * nullable. All other wrappers (default, readonly, catch, ...) are kept untouched.
 */
function unwrapOptional(schema: z.ZodType) {
  let current = schema;
  let optional = false;
  let nullable = false;

  for (;;) {
    if (current instanceof z.ZodOptional) {
      optional = true;
      current = current.unwrap() as z.ZodType;
    } else if (current instanceof z.ZodNullable) {
      nullable = true;
      current = current.unwrap() as z.ZodType;
    } else {
      break;
    }
  }

  return { schema: current, optional, nullable, nullish: optional || nullable };
}

function formModelField(schema: z.ZodType): z.ZodType {
  const { schema: inner, nullish } = unwrapOptional(schema);
  const result = mexMeta(nullish ? inner.nullable() : inner, {
    ...(schema.meta() ?? {}),
    ...(inner.meta() ?? {}),
  });
  return result;
}

/**
 * Creates a model schema ensuring no undefined value types exist on top-level fields.
 * @param schema The schema to transform into a form model schema.
 * @returns The transformed schema as form model not including undefined value types.
 */
export function formModelSchema<T extends z.ZodObject>(schema: T): FormModelSchema<T> {
  const shape = Object.fromEntries(
    Object.entries(schema.shape).map(([k, v]) => [k, formModelField(v as z.ZodType)]),
  );
  return copyMexMeta(z.object(shape), schema) as FormModelSchema<T>;
}

type FormModelCoreDeep<T> =
  T extends z.ZodObject<infer Shape extends z.core.$ZodShape>
    ? z.ZodObject<{ [K in keyof Shape]: FormModelFieldDeep<Shape[K]> }>
    : T extends z.ZodArray<infer Element extends z.ZodType>
      ? z.ZodArray<FormModelFieldDeep<Element>>
      : T extends z.ZodUnion<infer Options extends readonly z.ZodType[]>
        ? z.ZodUnion<{ [K in keyof Options]: FormModelFieldDeep<Options[K]> }>
        : T;

type FormModelFieldDeep<T> = T extends z.ZodOptional | z.ZodNullable
  ? z.ZodNullable<FormModelCoreDeep<Core<T>>>
  : FormModelCoreDeep<T>;

/**
 * Schema for form models ensures no undefined value types.
 */
export type FormModelSchemaDeep<T extends z.ZodObject> = FormModelCoreDeep<T>;

function formModelFieldDeep(schema: z.ZodType): z.ZodType {
  const { schema: inner, nullish } = unwrapOptional(schema);

  let converted: z.ZodType;
  if (inner instanceof z.ZodObject) {
    converted = formModelSchemaDeep(inner);
  } else if (inner instanceof z.ZodArray) {
    converted = z
      .array(formModelFieldDeep(inner.element as z.ZodType))
      .check(...((inner._zod.def.checks ?? []) as z.core.$ZodCheck<unknown>[]));
  } else if (inner instanceof z.ZodUnion) {
    converted = z.union(
      (inner.options as z.ZodType[]).map(formModelFieldDeep) as [
        z.ZodType,
        z.ZodType,
        ...z.ZodType[],
      ],
    );
  } else {
    converted = inner;
  }
  return copyMexMeta(nullish ? converted.nullable() : converted, inner);
}

/**
 * Creates a model schema ensuring no undefined value types existing in the model schema.
 * @param schema The schema to transform into a form model schema.
 * @returns The transformed schema as form model not including undefined value types.
 */
export function formModelSchemaDeep<T extends z.ZodObject>(schema: T): FormModelSchemaDeep<T> {
  const shape = Object.fromEntries(
    Object.entries(schema.shape).map(([k, v]) => [k, formModelFieldDeep(v as z.ZodType)]),
  );
  return copyMexMeta(z.object(shape), schema) as FormModelSchemaDeep<T>;
}
