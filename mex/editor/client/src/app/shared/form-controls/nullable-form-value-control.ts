import { computed, Directive, inject, input, model, output } from "@angular/core";
import type { FormField } from "@angular/forms/signals";
import { FORM_FIELD, type FormValueControl } from "@angular/forms/signals";

/**
 * A type that might be null.
 */
export type MaybeNull<T, TNullable extends boolean = false> = TNullable extends true ? T | null : T;

@Directive()
/**
 * Base implementation of a nullable form value control.
 */
export abstract class NullableFormValueControl<
  T,
  TNullable extends boolean = false,
> implements FormValueControl<MaybeNull<T, TNullable>> {
  // Throws NG0201 if used without [formField]. That is intended.
  protected readonly formField = inject(FORM_FIELD) as FormField<MaybeNull<T, TNullable>>;
  protected readonly field = computed(() => this.formField.field());

  readonly value = model.required<MaybeNull<T, TNullable>>();
  readonly nullable = input<TNullable>(false as TNullable);

  readonly disabled = input(false);
  readonly readonly = input(false);
  readonly touched = input(false);

  readonly touch = output<void>();

  abstract focus(options?: FocusOptions): void;
}
