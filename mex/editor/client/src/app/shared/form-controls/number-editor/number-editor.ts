import type { ElementRef } from "@angular/core";
import { afterRenderEffect, Component, input, viewChild } from "@angular/core";
import { MatFormField } from "@angular/material/form-field";
import { MatInput } from "@angular/material/input";

import type { MaybeNull } from "../nullable-form-value-control";
import { NullableFormValueControl } from "../nullable-form-value-control";

/**
 * Reads the number from a number input.
 * Returns null for an empty input and undefined for unparsable text (badInput).
 */
function readNumber(element: HTMLInputElement): number | null | undefined {
  if (element.validity.badInput) {
    return undefined;
  }
  const parsed = element.valueAsNumber;
  return Number.isNaN(parsed) ? null : parsed;
}

@Component({
  imports: [MatFormField, MatInput],
  selector: "mex-number-editor",
  templateUrl: "./number-editor.html",
})
/**
 * A FormValueControl to edit number | null.
 */
export class NumberEditor<TNullable extends boolean = false> extends NullableFormValueControl<
  number,
  TNullable
> {
  private readonly focusInput = viewChild.required<ElementRef<HTMLInputElement>>("focusInput");
  readonly placeholder = input<string>();

  constructor() {
    super();
    // Writes external value changes to the DOM, but only if the input does not
    // already show this number. This keeps half-typed text like "1." intact.
    afterRenderEffect(() => {
      const value = this.value() ?? null;
      const element = this.focusInput().nativeElement;
      if (readNumber(element) === value) {
        return;
      }
      element.value = value === null ? "" : String(value);
    });
  }

  override focus(options?: FocusOptions): void {
    this.focusInput().nativeElement.focus(options);
  }

  protected onInput(event: Event): void {
    const parsed = readNumber(event.target as HTMLInputElement);
    // Unparsable text: keep the last valid value.
    if (parsed === undefined) {
      return;
    }
    // Empty input on a non-nullable editor: keep the last valid value.
    if (parsed === null && !this.nullable()) {
      return;
    }
    this.value.set(parsed as MaybeNull<number, TNullable>);
  }
}
