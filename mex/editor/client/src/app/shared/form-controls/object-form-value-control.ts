import { computed, Directive, untracked } from "@angular/core";
import type { FieldTree, SchemaPath, SchemaPathTree } from "@angular/forms/signals";
import { disabled, form, readonly, transformedValue } from "@angular/forms/signals";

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
   * The draft of the object the inputs are bound to. Writing to it parses it and sets the value
   * right away, in the event handler of the input and not in an effect.
   */
  protected readonly placeholder = transformedValue<MaybeNull<T, TNullable>, T>(this.value, {
    format: (value) => value ?? this.createEmpty(),
    parse: (draft) => ({ value: this.toValue(draft) }),
  });
  protected readonly placeholderForm = form<T>(this.placeholder, (path) =>
    this.initializeForm(path),
  );

  protected override coerce(value: MaybeNull<T, TNullable>): MaybeNull<T, TNullable> {
    // an empty object of a nullable control is null, null in a non-nullable control is an object
    const update = this.toValue(value ?? this.createEmpty());
    const unchanged =
      update === null ? value === null : value !== null && this.areEqual(update, value);
    return unchanged ? value : update;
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

  /**
   * The value for a draft: null if it is empty and the control is nullable. It keeps the tracking
   * symbols of the previous object, but none of its keys: after a schema change they belong to the
   * old schema.
   * @param draft The edited object.
   * @returns The value to set.
   */
  protected toValue(draft: T): MaybeNull<T, TNullable> {
    const current = { ...draft } as T;
    const previous = untracked(() => this.value());
    if (previous !== null && typeof previous === "object") {
      copyTracking(previous as Record<PropertyKey, unknown>, current);
    }
    return (this.isEmpty(current) && this.nullable() ? null : current) as MaybeNull<T, TNullable>;
  }

  /**
   * Replaces the whole object, for example after a choice in a menu.
   * @param value The new object.
   */
  protected updateValue(value: T): void {
    this.placeholder.set(value);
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
