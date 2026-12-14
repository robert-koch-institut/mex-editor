import type { ZodType } from "zod";
import type { z } from "zod";

import type { ReferenceType } from ".";

interface MexMeta {
  description?: string;
  recommended?: boolean;
  referenceTypes?: ReferenceType[];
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
  const sourceMeta = schema.meta();
  const metaUpdate = { ...sourceMeta, ...value };
  if (Object.values(metaUpdate).length === 0) return schema;

  return schema.meta(metaUpdate);
}

/**
 * Copies the mexMeta from one schema to another.
 * @param toSchema The schema where mexMeta will be copied to.
 * @param fromSchema The schema where mexMeta is copied from.
 * @returns The @argument toSchema including mexMeta from the @argument fromSchema.
 */
export function copyMexMeta<T extends z.ZodType>(toSchema: T, fromSchema: z.ZodType): T {
  return mexMeta(toSchema, fromSchema.meta() ?? {});
}

/**
 * Marks the given fieldSchema as recommended.
 * @param fieldSchema The field to mark as recommended.
 */
export function recommended<T extends ZodType>(fieldSchema: T): T {
  const recom = fieldSchema.meta({ recommended: true });
  const result = copyMexMeta(recom, fieldSchema);
  return result;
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
