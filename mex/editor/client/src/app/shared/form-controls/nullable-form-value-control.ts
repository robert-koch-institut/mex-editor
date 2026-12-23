import {
  computed,
  Directive,
  effect,
  inject,
  input,
  model,
  output,
  untracked,
} from "@angular/core";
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
  protected readonly formField = inject(FORM_FIELD) as FormField<MaybeNull<T, TNullable>>;
  protected readonly field = computed(() => this.formField.field());

  readonly value = model.required<MaybeNull<T, TNullable>>();
  readonly nullable = input<TNullable>(false as TNullable);

  readonly disabled = input(false);
  readonly readonly = input(false);
  readonly touched = input(false);

  readonly touch = output<void>();

  constructor() {
    // Corrections have to be done before the control is rendered with a value that does not fit,
    // that is why this is a (component) effect. What the user enters is written right away, in the
    // event handler, so that the form never changes in the middle of a change detection pass.
    effect(() => {
      const value = this.value();
      const coerced = this.coerce(value);
      if (!Object.is(coerced, value)) {
        untracked(() => this.value.set(coerced));
      }
    });
  }

  /**
   * Corrects a value that does not fit the control, for example `null` in a control that is not
   * nullable. Runs whenever the value, or a signal read here, changes.
   *
   * Only for corrections. What the user enters has to be written right away, in the event handler
   * (or by `transformedValue`), never in here.
   * @param value The current value.
   * @returns The value itself if it fits, or the value to set instead.
   */
  protected coerce(value: MaybeNull<T, TNullable>): MaybeNull<T, TNullable> {
    return value;
  }

  abstract focus(options?: FocusOptions): void;
}
