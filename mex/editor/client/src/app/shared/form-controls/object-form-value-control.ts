import { computed, Directive, effect, linkedSignal, untracked } from "@angular/core";
import type { FieldTree, SchemaPath, SchemaPathTree } from "@angular/forms/signals";
import { disabled, form, readonly } from "@angular/forms/signals";

import type { MaybeNull } from "./nullable-form-value-control";
import { NullableFormValueControl } from "./nullable-form-value-control";

@Directive()
/**
 * Base form value control for objects.
 *
 * Note: A nullable control has `value === null` while nothing has been entered. In that state
 * there are no child fields to bind inputs to. The `placeholder` is a small draft
 * object with its own form (`placeholderForm`) that stands in for the missing
 * fields, so the inputs always have something to bind to and nothing the user types is lost.
 */
export abstract class ObjectFormValueControl<
  T extends Record<string, unknown>,
  TNullable extends boolean = false,
> extends NullableFormValueControl<T, TNullable> {
  protected readonly tree = computed(() => {
    return this.field()().fieldTree as FieldTree<T>;
  });

  /**
   * Returns the child field for `key`, or `undefined` if this control is bound to a field that has
   * been replaced in the meantime.
   *
   * Note: Items of an array are identified by index if they are `null` or primitives, and by identity
   * (a tracking symbol on the object) if they are objects. If an item changes from `null` to an
   * object, or an object is replaced by a new one, Signal Forms creates a new field for it. For one
   * change detection pass this control is still bound to the old, orphaned field, and reading
   * a child of it throws (NG01902 or NG01904). Callers fall back to the placeholder form until
   * the control is bound to the new field. Any other error is rethrown.
   * @param key The key of the child.
   * @returns The child field, or `undefined` if the own field is orphaned.
   */
  protected childField<K extends keyof T & string>(key: K): FieldTree<T[K]> | undefined {
    try {
      return (this.tree() as unknown as Record<K, FieldTree<T[K]> | undefined>)[key];
    } catch (error) {
      if (isOrphanFieldError(error)) {
        return undefined;
      }
      throw error;
    }
  }

  protected readonly placeholder = linkedSignal(() => this.value() ?? this.createEmpty(), {
    equal: (left, right) => {
      return this.areEqual(left, right);
    },
  });
  protected readonly placeholderForm = form<T>(this.placeholder, (path) =>
    this.initializeForm(path),
  );

  constructor() {
    super();

    effect(() => {
      const nullable = this.nullable();
      const current = this.placeholder();
      untracked(() => this.updateValue(current, nullable));
    });
  }

  protected abstract areEqual(left: T, right: T): boolean;
  protected abstract createEmpty(): T;

  protected initializeForm(path: SchemaPathTree<T>): void {
    disabled(path as SchemaPath<unknown>, { when: () => this.disabled() });
    readonly(path as SchemaPath<unknown>, { when: () => this.readonly() });
  }

  protected isEmpty(value: T) {
    return this.areEqual(value, this.createEmpty());
  }

  protected updateValue(value: T, nullable: TNullable) {
    // Keep the tracking symbols of the previous object, but none of its keys: after a schema
    // change they belong to the old schema.
    const current = { ...value } as T;
    const previous = this.value();
    if (previous !== null && typeof previous === "object") {
      copyTracking(previous as Record<PropertyKey, unknown>, current);
    }
    const update = this.isEmpty(current) && nullable ? null : current;
    this.value.set(update as MaybeNull<T, TNullable>);
  }
}

/**
 * Whether the error is thrown by Signal Forms when a field is read that is not part of the model
 * anymore: NG01902 (property or index not found) or NG01904 (element not found in array).
 * @param error The caught error.
 * @returns True for an orphan field error.
 */
function isOrphanFieldError(error: unknown): boolean {
  return error instanceof Error && /^NG0190[24]\b/.test(error.message);
}

/**
 * Copies the tracking properties of the given source to the target object.
 * @param source The source to read the tracking properties.
 * @param target The target to write the read tracking properties.
 */
function copyTracking(source: Record<PropertyKey, unknown>, target: Record<PropertyKey, unknown>) {
  for (const sym of Object.getOwnPropertySymbols(source)) {
    target[sym] = source[sym];
  }
}
