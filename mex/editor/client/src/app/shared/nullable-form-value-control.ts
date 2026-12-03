import { Directive, inject, input, model } from "@angular/core";
import type { FormField } from "@angular/forms/signals";
import { FORM_FIELD, type FormValueControl } from "@angular/forms/signals";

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
  TItem = MaybeNull<T, TNullable>,
> implements FormValueControl<TItem> {
  // Throws NG0201 if used without [formField]. That is intended.
  protected readonly formField = inject(FORM_FIELD) as FormField<MaybeNull<T, TNullable>>;

  readonly value = model.required<TItem>();
  readonly nullable = input(false as TNullable);
}
