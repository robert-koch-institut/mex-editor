import type { PipeTransform } from "@angular/core";
import { Pipe } from "@angular/core";
import type {
  Field,
  FieldTree,
  ReadonlyFieldTree,
  SchemaPath,
  SchemaPathTree,
} from "@angular/forms/signals";
import { applyEach, createMetadataKey, metadata } from "@angular/forms/signals";
import z from "zod";

import { unwrapDetailed } from "./models/zod-util";

const fieldLabelKeyMetadataKey = createMetadataKey<string>();
const fieldDescriptionKeyMetadataKey = createMetadataKey<string>();

/**
 * Adds label keys and description keys to each property of an object schema,
 * recursing through nested objects and arrays in a single pass.
 */
export function addObjectMetadata<T extends object>(
  path: SchemaPathTree<T>,
  schema: z.ZodObject,
  parentPrefix = "",
) {
  const children = path as unknown as Record<string, SchemaPath<unknown>>;
  const prefix = schema.meta()?.title ?? parentPrefix;

  for (const [key, fieldSchema] of Object.entries(schema.shape)) {
    if (key.startsWith("$")) continue; // skip the $type discriminator
    const innerKey = prefix ? `${prefix}.${key}` : key;
    const childPath = children[key];

    metadata(childPath, fieldLabelKeyMetadataKey, () => innerKey);
    metadata(childPath, fieldDescriptionKeyMetadataKey, () => `${innerKey}.description`);

    const inner = unwrapDetailed(fieldSchema).schema;
    if (inner instanceof z.ZodObject) {
      addObjectMetadata(childPath as SchemaPathTree<object>, inner, innerKey);
    } else if (inner instanceof z.ZodArray) {
      const element = unwrapDetailed(inner.element as z.ZodType).schema;
      if (element instanceof z.ZodObject) {
        applyEach(childPath as SchemaPath<unknown[]>, (item) => {
          metadata(item, fieldLabelKeyMetadataKey, () => innerKey);
          metadata(item, fieldDescriptionKeyMetadataKey, () => `${innerKey}.description`);
          addObjectMetadata(item as SchemaPathTree<object>, element, innerKey);
        });
      }
    }
  }
}

/**
 * Names of defined field metadata.
 */
export type FieldMetadataName = "labelKey" | "descriptionKey";

const whatMap = {
  labelKey: fieldLabelKeyMetadataKey,
  descriptionKey: fieldDescriptionKeyMetadataKey,
};

/**
 * Reads metadata from given field.
 * @param field The field to read the metadata from.
 * @param name The name of the metadata to read.
 * @returns Returns the read metadata if present; otherwise undefined.
 */
export function readFieldMetadata<T>(
  field: Field<T> | ReadonlyFieldTree<T>,
  name: FieldMetadataName,
) {
  const state = field();
  const key = whatMap[name];
  return state.hasMetadata(key) ? state.metadata(key)!() : undefined;
}

@Pipe({
  name: "fieldMetadata",
})
/**
 * Pipe to read metadata from a field.
 */
export class FieldMetadataPipe implements PipeTransform {
  transform<T>(value: Field<T> | FieldTree<T> | ReadonlyFieldTree<T>, name: FieldMetadataName) {
    return readFieldMetadata(value, name);
  }
}
