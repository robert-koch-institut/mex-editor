import type { z, ZodType } from "zod";

import type { ReferenceSelectTypes } from "../form-controls/reference-select/reference-select";

interface MexMeta {
  description?: string;
  recommended?: boolean;
  referenceTypes?: ReferenceSelectTypes[];
  title?: string;
}

declare module "zod" {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface GlobalMeta extends MexMeta {}
}

/**
 * Sets mex specific meta on the given schema and ensures to keep mex meta values.
 * @param schema The schema to add the meta to.
 * @param value The new value for mex meta.
 * @returns The new schema with given meta.
 */
export function mexMeta<T extends z.ZodType>(schema: T, value: MexMeta) {
  if (Object.values(value).length === 0) return schema;

  const sourceMeta = schema.meta();
  return schema.meta({ ...sourceMeta, ...value });
}

/**
 * Copies the mexMeta from one schema to another.
 * @param toSchema The schema where mexMeta will be copied to.
 * @param fromSchema The schema where mexMeta is copied from.
 * @returns The @argument toSchema including mexMeta from the @argument fromSchema.
 */
export function copyMexMeta(toSchema: z.ZodType, fromSchema: z.ZodType): z.ZodType {
  return mexMeta(toSchema, fromSchema.meta() ?? {});
}

/**
 * Marks the given fieldSchema as recommended.
 * @param fieldSchema The field to mark as recommended.
 */
export function recommended<T extends ZodType>(fieldSchema: T): T {
  return fieldSchema.meta({ recommended: true });
}

/**
 * Marks the given fieldSchema as recommended.
 * @param fieldSchema The field to mark as recommended.
 * @returns Returns true if the given field is recommended; otherwise false.
 */
export function isRecommended<T extends ZodType>(fieldSchema: T): boolean {
  const meta = fieldSchema.meta();
  return !!meta && !!meta.recommended;
}
