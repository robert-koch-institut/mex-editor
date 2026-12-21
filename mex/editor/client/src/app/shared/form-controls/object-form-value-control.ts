import { afterRenderEffect, computed, Directive, linkedSignal, untracked } from "@angular/core";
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

    // Not a plain `effect`: a component effect runs in the middle of a change detection pass, after
    // the ancestors of this control have been refreshed. If this control is an item of an array that
    // changes from `null` to an object, the form creates a new field for the item, and this control
    // would still read the children of the replaced field in the same pass, which throws
    // "NG01902: Orphan field". After the render, the next pass hands over the new field first.
    afterRenderEffect(() => {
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
 * Copies the tracking properties of the given source to the target object.
 * @param source The source to read the tracking properties.
 * @param target The target to write the read tracking properties.
 */
function copyTracking(source: Record<PropertyKey, unknown>, target: Record<PropertyKey, unknown>) {
  for (const sym of Object.getOwnPropertySymbols(source)) {
    target[sym] = source[sym];
  }
}
