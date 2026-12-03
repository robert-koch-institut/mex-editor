import type { ElementRef } from "@angular/core";
import { Component, input, viewChild } from "@angular/core";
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
  private readonly focusInput = viewChild.required<ElementRef<HTMLInputElement>>("focusInput");
  readonly placeholder = input<string>();

  override focus(_options?: FocusOptions): void {
    this.focusInput().nativeElement.focus();
  }

  protected onInput(event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    const update = text === "" && this.nullable() ? null : text;
    this.value.set(update as MaybeNull<string, TNullable>);
  }
}
