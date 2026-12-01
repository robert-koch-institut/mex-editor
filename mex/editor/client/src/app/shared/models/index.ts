/* eslint-disable @typescript-eslint/naming-convention */
import z from "zod";

import {
  CreateContactPointSchema,
  CreateOrganizationSchema,
  CreatePersonSchema,
} from "./create-item";
import { PreviewContactPointSchema } from "./generated/contact-point";
import { PreviewOrganizationSchema } from "./generated/organization";
import { PreviewOrganizationalUnitSchema } from "./generated/organizational-unit";
import { PreviewPersonSchema } from "./generated/person";
import type { Link, LinkLanguage, Text, TextLanguage } from "./generated/shared";
import { LinkLanguageSchema, LinkSchema, TextLanguageSchema, TextSchema } from "./generated/shared";
import { formModel } from "./zod-form-model";
import { createEmptyValue } from "./zod-util";

/**
 * UnionSchema for all preview items.
 */
export const PreviewItemSchema = z.union([
  PreviewOrganizationSchema,
  PreviewContactPointSchema,
  PreviewPersonSchema,
  PreviewOrganizationalUnitSchema,
]);

/**
 * UnionType for all preview items.
 */
export type PreviewItem = z.infer<typeof PreviewItemSchema>;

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
 * Catgegory for Field.
 */
export type FieldCategory = "optional" | "recommended" | "required";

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
 * Schema for link in forms.
 */
export const LinkFormModelSchema = formModel(LinkSchema);

/**
 * Model for link in forms.
 */
export type LinkFormModel = z.infer<typeof LinkFormModelSchema>;

/**
 * Schema for text in forms.
 */
export const TextFormModelSchema = formModel(TextSchema);
/**
 * Model for text in forms.
 */
export type TextFormModel = z.infer<typeof TextFormModelSchema>;

/**
 * Creates a new mex item.
 * @param schema The schema to create the item for.
 * @param currentLanguage Current language.
 * @returns New item based on schema.
 */
export function createNewMexItem<T extends z.ZodType>(
  schema: T,
  currentLanguage: string,
): z.infer<T> {
  if (schema === (LinkSchema as unknown)) {
    const emptyLink: Link = {
      url: "",
      language: asLinkLanguage(currentLanguage),
    };
    return emptyLink as z.infer<T>;
  }

  if (schema === (TextSchema as unknown)) {
    const emptyText: Text = { value: "", language: asTextLanguage(currentLanguage) };
    return emptyText as z.infer<T>;
  }

  if (schema === (LinkFormModelSchema as unknown)) {
    return {
      url: "",
      title: null,
      language: asLinkLanguage(currentLanguage),
    } as z.infer<T>;
  }

  if (schema === (TextFormModelSchema as unknown)) {
    const emptyText: TextFormModel = {
      value: "",
      language: asTextLanguage(currentLanguage),
    };
    return emptyText as z.infer<T>;
  }
  return createEmptyValue<T>(schema, (x) => createNewMexItem(x, currentLanguage));
}
