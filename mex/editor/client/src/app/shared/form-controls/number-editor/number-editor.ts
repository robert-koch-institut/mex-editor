import type { ElementRef } from "@angular/core";
import { Component, input, viewChild } from "@angular/core";
import { transformedValue } from "@angular/forms/signals";
import { MatFormField } from "@angular/material/form-field";
import { MatInput } from "@angular/material/input";

import type { MaybeNull } from "../nullable-form-value-control";
import { NullableFormValueControl } from "../nullable-form-value-control";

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
  readonly placeholder = input<string>();

  protected readonly rawValue = transformedValue(this.value, {
    format: (value) => (value === null ? "" : String(value)),

    parse: (raw) => {
      const update = raw === "" && this.nullable() ? null : Number(raw);
      return { value: update as MaybeNull<number, TNullable> };
    },
  });

  protected override coerce(value: MaybeNull<number, TNullable>): MaybeNull<number, TNullable> {
    return (this.nullable() ? value : (value ?? 0)) as MaybeNull<number, TNullable>;
  }

  private readonly focusInput = viewChild.required<ElementRef<HTMLInputElement>>("focusInput");
  override focus(options?: FocusOptions): void {
    this.focusInput().nativeElement.focus(options);
  }
}
