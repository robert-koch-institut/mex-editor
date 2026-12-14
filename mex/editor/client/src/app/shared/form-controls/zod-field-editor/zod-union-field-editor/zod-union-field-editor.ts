import type { ElementRef } from "@angular/core";
import { Component, input, viewChild } from "@angular/core";
import type z from "zod";

import { NullableFormValueControl } from "../../nullable-form-value-control";

@Component({
  imports: [],
  selector: "mex-zod-union-field-editor",
  styleUrl: "./zod-union-field-editor.scss",
  templateUrl: "./zod-union-field-editor.html",
})
/**
 * Component to render zod union schema as input editor.
 */
export class ZodUnionFieldEditor<
  T extends z.ZodUnion,
  TNullable extends boolean = false,
> extends NullableFormValueControl<z.infer<T>, TNullable> {
  readonly schema = input.required<T>();

  protected readonly activeFocusContol = viewChild<ElementRef<HTMLElement>>("focusControl");

  override focus(options?: FocusOptions): void {
    this.activeFocusContol()?.nativeElement.focus(options);
  }
}
