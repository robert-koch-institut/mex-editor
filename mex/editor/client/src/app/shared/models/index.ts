/* eslint-disable @typescript-eslint/naming-convention */
import z from "zod";

import type { CreateItem } from "./create-item";
import {
  CreateContactPointSchema,
  CreateOrganizationSchema,
  CreatePersonSchema,
} from "./create-item";
import { type PreviewContactPoint, PreviewContactPointSchema } from "./generated/contact-point";
import { type PreviewOrganization, PreviewOrganizationSchema } from "./generated/organization";
import type { PreviewOrganizationalUnit } from "./generated/organizational-unit";
import { type PreviewPerson, PreviewPersonSchema } from "./generated/person";
import type { LinkLanguage, TextLanguage } from "./generated/shared";
import { LinkLanguageSchema, LinkSchema, TextLanguageSchema, TextSchema } from "./generated/shared";
import { formModelSchema } from "./zod-form-model";
import { mexMeta } from "./zod-meta";

/**
 * UnionType for all preview items.
 */
export type PreviewItem =
  PreviewOrganizationalUnit | PreviewContactPoint | PreviewPerson | PreviewOrganization;

/**
 * Catgegory for Field.
 */
export type FieldCategory = "optional" | "recommended" | "required";

/**
 * Schema for UnionType for CreatePerson and PreviewPerson
 */
export const CreateOrPreviewPersonSchema = z.union([PreviewPersonSchema, CreatePersonSchema]);

/**
 * UnionType for CreatePerson and PreviewPerson.
 */
export type CreateOrPreviewPerson = z.infer<typeof CreateOrPreviewPersonSchema>;

/**
 * Schema for UnionType for CreateContactPoint and PreviewContactPoint.
 */
export const CreateOrPreviewContactPointSchema = z.union([
  PreviewContactPointSchema,
  CreateContactPointSchema,
]);

/**
 * UnionType for CreateContactPoint and PreviewContactPoint.
 */
export type CreateOrPreviewContactPoint = z.infer<typeof CreateOrPreviewContactPointSchema>;

/**
 * Schema for UnionType for CreateOrganization and PreviewOrganization.
 */
export const CreateOrPreviewOrganizationSchema = z.union([
  PreviewOrganizationSchema,
  CreateOrganizationSchema,
]);

/**
 * UnionType for CreateOrganization and PreviewOrganization.
 */
export type CreateOrPreviewOrganization = z.infer<typeof CreateOrPreviewOrganizationSchema>;

/**
 * Schema for link in a form.
 */
export const LinkFormModelSchema = formModelSchema(mexMeta(LinkSchema, { title: "Link" }));
/**
 * Model for link in a form.
 */
export type LinkFormModel = z.infer<typeof LinkFormModelSchema>;

/**
 * Schema for text in a form.
 */
export const TextFormModelSchema = formModelSchema(mexMeta(TextSchema, { title: "Text" }));
/**
 * Model for text in forms.
 */
export type TextFormModel = z.infer<typeof TextFormModelSchema>;

/**
 * Gives the given string as LinkLanguage. If its not a valid LinkLanguage it will fallback to "de".
 * @param value The given value to give back as LinkLanguage.
 * @returns Returns value as LinkLanguage; if its no valid LinkLanguage it will fallback to "de".
 */
export function asLinkLanguage(value: string): LinkLanguage {
  const result = LinkLanguageSchema.safeParse(value);
  return result.success ? result.data : "de";
}

/**
 * Gives the given string as TextLanguage. If its not a valid TextLanguage it will fallback to "de".
 * @param value The given value to give back as TextLanguage.
 * @returns Returns value as TextLanguage; if its no valid TextLanguage it will fallback to "de".
 */
export function asTextLanguage(value: string): TextLanguage {
  const result = TextLanguageSchema.safeParse(value);
  return result.success ? result.data : "de";
}

/**
 * All valid reference types as literal.
 */
export type ReferenceType = "Person" | "ContactPoint" | "OrganizationalUnit" | "Organization";

/**
 * All valid reference items.
 */
export type ReferenceItem = PreviewItem | CreateItem;
