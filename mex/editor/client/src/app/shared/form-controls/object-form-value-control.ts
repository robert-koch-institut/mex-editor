import { computed, Directive, effect, linkedSignal, untracked } from "@angular/core";
import type { FieldTree, SchemaPath, SchemaPathTree } from "@angular/forms/signals";
import { disabled, form, readonly } from "@angular/forms/signals";

import type { MaybeNull } from "./nullable-form-value-control";
import { NullableFormValueControl } from "./nullable-form-value-control";
import { copyTracking } from "./zod-field-editor/helper";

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
   * Returns the child field for `key`, or `undefined` if there is none (yet).
   *
   * Items of an array are tracked by identity if they are objects and by index if they are `null`.
   * When an item changes from `null` to an object, its field node is replaced, and for one change
   * detection pass this control is still bound to the old node, which throws NG01902 when read.
   */
  protected childField<K extends keyof T & string>(key: K): FieldTree<T[K]> | undefined {
    try {
      return (this.tree() as unknown as Record<K, FieldTree<T[K]> | undefined>)[key];
    } catch {
      return undefined;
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
