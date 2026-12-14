import z from "zod";

import type { ReferenceType } from ".";
import {
  CreateContactPointSchema,
  CreateOrganizationSchema,
  CreatePersonSchema,
} from "./create-item";
import { PreviewContactPointSchema } from "./generated/contact-point";
import { PreviewOrganizationSchema } from "./generated/organization";
import { PreviewOrganizationalUnitSchema } from "./generated/organizational-unit";
import { PreviewPersonSchema } from "./generated/person";
import { copyMexMeta, mexMeta } from "./zod-meta";
import { unwrapDetailed } from "./zod-util";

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
 * Schema for all valid reference type objects.
 */
export type ReferenceItemSchemaFor<K extends ReferenceType> = z.ZodType<
  z.output<ReferenceMembers[K][number]>,
  z.input<ReferenceMembers[K][number]>
>;

type ReferenceBase = z.ZodString | z.ZodArray<z.ZodString>;

/** Schemas that relabels `reference()` (defined flat to ensure no recursive types). */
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
  const unwrapped = unwrapDetailed(schema);
  if (unwrapped.nullable) {
    return buildReference(unwrapped.schema as ReferenceSource, item).nullable();
  }
  if (unwrapped.optional) {
    return buildReference(unwrapped.schema as ReferenceSource, item).optional();
  }
  if (unwrapped.schema instanceof z.ZodArray) {
    return z
      .array(item)
      .check(...((unwrapped.schema._zod.def.checks ?? []) as z.core.$ZodCheck<unknown>[]));
  }
  return item;
}

/**
 * Replaces every string and string-array with schemas representing the correct models. It also adds the given referenceType to `referenceTypes` meta.
 * @param schema The schema to transform to reference schema.
 * @param referenceTypes The reference types that are allowed.
 * @returns The reference schema field.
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
