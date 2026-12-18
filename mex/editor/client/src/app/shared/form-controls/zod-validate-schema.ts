import type { ReadonlyFieldTree, SchemaPath } from "@angular/forms/signals";
import { standardSchemaError, validateTree } from "@angular/forms/signals";
import type z from "zod";

function resolveFieldTree(
  root: ReadonlyFieldTree<unknown>,
  path: readonly PropertyKey[],
): ReadonlyFieldTree<unknown> {
  let current = root;
  for (const key of path) {
    const child = (
      current as unknown as Record<PropertyKey, ReadonlyFieldTree<unknown> | undefined>
    )[key];
    if (child === undefined) {
      break;
    }
    current = child;
  }
  return current;
}

/**
 * Validates a field against a zod schema that is resolved lazily and reactively,
 * so the schema may be a signal (e.g. a component input).
 *
 * @param skip return true to treat the current value as valid without parsing it
 */
export function validateZodSchema(
  path: SchemaPath<unknown>,
  schema: () => z.ZodType,
  skip: (value: unknown) => boolean = () => false,
): void {
  validateTree(path, ({ value, fieldTreeOf }) => {
    const current = value();
    if (skip(current)) {
      return [];
    }
    const result = schema().safeParse(current);
    if (result.success) {
      return [];
    }
    const root = fieldTreeOf(path);
    return result.error.issues.map((issue) =>
      standardSchemaError(issue, { fieldTree: resolveFieldTree(root, issue.path) }),
    );
  });
}
