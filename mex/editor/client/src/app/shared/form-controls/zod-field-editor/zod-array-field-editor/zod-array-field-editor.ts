import { Component, computed, forwardRef, input, viewChild } from "@angular/core";
import { FormField } from "@angular/forms/signals";
import { TranslocoPipe } from "@jsverse/transloco";
import type z from "zod";

import { FieldErrors } from "../../../field-errors/field-errors";
import { createEmptyValue, unwrapDetailed } from "../../../models/zod-util";
import {
  ArrayFormValueControl,
  ArrayItemTemplate,
} from "../../array-form-value-control/array-form-value-control";
import { NullableFormValueControl } from "../../nullable-form-value-control";
import { ZodFieldEditor } from "../zod-field-editor";

@Component({
  imports: [
    ArrayFormValueControl,
    ArrayItemTemplate,
    FieldErrors,
    FormField,
    forwardRef(() => ZodFieldEditor),
    TranslocoPipe,
  ],
  selector: "mex-zod-array-field-editor",
  styleUrl: "./zod-array-field-editor.scss",
  templateUrl: "./zod-array-field-editor.html",
})
/**
 * DOCS
 */
export class ZodArrayFieldEditor<
  T extends z.ZodArray,
  TNullable extends boolean = false,
> extends NullableFormValueControl<z.infer<T>, TNullable> {
  schema = input.required<T>();

  elementSchema = computed(() => this.schema().element as z.ZodType);
  elementSchemaNullable = computed(() => unwrapDetailed(this.elementSchema()).nullable);

  protected createEmptyItem() {
    return () => createEmptyValue(this.elementSchema());
  }

  protected readonly focusControl = viewChild.required(ArrayFormValueControl);

  override focus(options?: FocusOptions): void {
    this.focusControl().focus(options);
  }
}
