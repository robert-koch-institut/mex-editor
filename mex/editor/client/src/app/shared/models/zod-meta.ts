import type { ZodType } from "zod";
import { z } from "zod";

import {
  CreateContactPointSchema,
  CreateOrganizationSchema,
  CreatePersonSchema,
} from "./create-item";
import { PreviewContactPointSchema } from "./generated/contact-point";
import { PreviewOrganizationSchema } from "./generated/organization";
import { PreviewOrganizationalUnitSchema } from "./generated/organizational-unit";
import { PreviewPersonSchema } from "./generated/person";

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

/**
 * Name eines Referenztyps, z. B. "Person".
 * Explizit definiert (nicht aus den Schemas abgeleitet), da er in `GlobalMeta` verwendet wird
 * und sonst eine zirkuläre Typreferenz entsteht.
 */
export type ReferenceType = "Person" | "ContactPoint" | "OrganizationalUnit" | "Organization";

const referenceMembers = {
  // eslint-disable-next-line @typescript-eslint/naming-convention
  Person: [CreatePersonSchema, PreviewPersonSchema],
  // eslint-disable-next-line @typescript-eslint/naming-convention
  ContactPoint: [CreateContactPointSchema, PreviewContactPointSchema],
  // eslint-disable-next-line @typescript-eslint/naming-convention
  OrganizationalUnit: [PreviewOrganizationalUnitSchema],
  // eslint-disable-next-line @typescript-eslint/naming-convention
  Organization: [CreateOrganizationSchema, PreviewOrganizationSchema],
} as const satisfies Record<ReferenceType, readonly [z.ZodType, ...z.ZodType[]]>;

type ReferenceMembers = typeof referenceMembers;

/**
 * Schema aller zulässigen Objekte für die Referenztypen `K` (Output- und Input-Typ bleiben erhalten).
 */
export type ReferenceItemSchemaFor<K extends ReferenceType> = z.ZodType<
  z.output<ReferenceMembers[K][number]>,
  z.input<ReferenceMembers[K][number]>
>;

type ReferenceBase = z.ZodString | z.ZodArray<z.ZodString>;

/** Schemas, die `reference()` umlabeln kann (flach definiert, um rekursive Typen zu vermeiden). */
export type ReferenceSource =
  | ReferenceBase
  | z.ZodOptional<ReferenceBase>
  | z.ZodNullable<ReferenceBase>
  | z.ZodOptional<z.ZodNullable<ReferenceBase>>
  | z.ZodNullable<z.ZodOptional<ReferenceBase>>;

/**
 * Type for zod reference result.
 */
export type ReferenceResult<T extends ReferenceSource, K extends ReferenceType> =
  T extends z.ZodOptional<infer Inner extends ReferenceSource>
    ? z.ZodOptional<ReferenceResult<Inner, K>>
    : T extends z.ZodNullable<infer Inner extends ReferenceSource>
      ? z.ZodNullable<ReferenceResult<Inner, K>>
      : T extends z.ZodArray<z.ZodString>
        ? z.ZodArray<ReferenceItemSchemaFor<K>>
        : ReferenceItemSchemaFor<K>;

function buildItemSchema(referenceTypes: readonly ReferenceType[]): z.ZodType {
  const members: z.ZodType[] = referenceTypes.flatMap((type) => [...referenceMembers[type]]);
  const [first, ...rest] = members;
  if (first === undefined) {
    throw new Error("reference() benötigt mindestens einen Referenztyp.");
  }
  return rest.length === 0 ? first : z.union([first, ...rest]);
}

function buildReference(schema: ReferenceSource, item: z.ZodType): z.ZodType {
  if (schema instanceof z.ZodOptional) {
    return buildReference(schema.unwrap() as ReferenceSource, item).optional();
  }
  if (schema instanceof z.ZodNullable) {
    return buildReference(schema.unwrap() as ReferenceSource, item).nullable();
  }
  if (schema instanceof z.ZodArray) {
    return z.array(item).check(...((schema._zod.def.checks ?? []) as z.core.$ZodCheck<unknown>[]));
  }
  return item;
}

/**
 * Ersetzt ein Referenz-Schema (String bzw. String-Array, ggf. optional/nullable)
 * durch das Schema der Objekte der angegebenen Referenztypen.
 * Optionalität und Nullability bleiben erhalten; Checks des Quellschemas werden nicht übernommen.
 * Die Referenztypen stehen zusätzlich als `referenceTypes` in den Metadaten des Ergebnisschemas
 * (`schema.meta()?.referenceTypes`).
 */
export function reference<T extends ReferenceSource, K extends ReferenceType>(
  schema: T,
  referenceTypes: readonly K[],
): ReferenceResult<T, K> {
  const uniqueTypes = [...new Set(referenceTypes)];
  const referenceType = mexMeta(buildReference(schema, buildItemSchema(uniqueTypes)), {
    referenceTypes: uniqueTypes,
  });
  return copyMexMeta(referenceType, schema) as ReferenceResult<T, K>;
}
