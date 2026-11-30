import { Directive, input, model } from "@angular/core";
import type { FormValueControl } from "@angular/forms/signals";

/**
 * A type that might be null.
 */
export type MaybeNull<T, TNullable extends boolean = false> =
  T | ([TNullable] extends [true] ? null : never);

@Directive()
/**
 * Base implementation of a nullable form value control.
 */
export abstract class NullableFormValueControl<
  T,
  TNullable extends boolean = false,
> implements FormValueControl<MaybeNull<T, TNullable>> {
  readonly value = model.required<MaybeNull<T, TNullable>>();

  readonly nullable = input(false as TNullable);
}
