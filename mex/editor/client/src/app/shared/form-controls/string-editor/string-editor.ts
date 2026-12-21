import type { ElementRef } from "@angular/core";
import { Component, input, viewChild } from "@angular/core";
import { transformedValue } from "@angular/forms/signals";
import { MatFormField } from "@angular/material/form-field";
import { MatInput } from "@angular/material/input";

import type { MaybeNull } from "../nullable-form-value-control";
import { NullableFormValueControl } from "../nullable-form-value-control";

@Component({
  imports: [MatFormField, MatInput],
  selector: "mex-string-editor",
  styleUrl: "./string-editor.scss",
  templateUrl: "./string-editor.html",
})
/**
 * A FormValueControl to edit string | null.
 */
export class StringEditor<TNullable extends boolean = false> extends NullableFormValueControl<
  string,
  TNullable
> {
  readonly placeholder = input<string>();

  protected readonly rawValue = transformedValue(this.value, {
    format: (value) => value ?? "",

    parse: (raw) => {
      const update = raw === "" && this.nullable() ? null : raw;
      return { value: update as MaybeNull<string, TNullable> };
    },
  });

  protected override coerce(value: MaybeNull<string, TNullable>): MaybeNull<string, TNullable> {
    const update = this.nullable() ? (value === "" ? null : value) : (value ?? "");
    return update as MaybeNull<string, TNullable>;
  }

  private readonly focusInput = viewChild.required<ElementRef<HTMLInputElement>>("focusInput");
  override focus(_options?: FocusOptions): void {
    this.focusInput().nativeElement.focus();
  }
}
