import { JsonPipe } from "@angular/common";
import { Component, computed, ElementRef, forwardRef, input, viewChild } from "@angular/core";
import type { Field } from "@angular/forms/signals";
import { FormField } from "@angular/forms/signals";
import { type FormValueControl } from "@angular/forms/signals";
import { TranslocoPipe } from "@jsverse/transloco";
import type z from "zod";

import { FieldErrors } from "../../field-errors/field-errors";
import { createEmptyValue } from "../../models/zod-util";
import {
  ArrayFormValueControl,
  ArrayItemTemplate,
} from "../array-form-value-control/array-form-value-control";
import { Datepicker } from "../datepicker/datepicker";
import { LinkEditor } from "../link-editor/link-editor";
import { NullableFormValueControl } from "../nullable-form-value-control";
import { NumberEditor } from "../number-editor/number-editor";
import { ReferenceSelect } from "../reference-select/reference-select";
import { StringEditor } from "../string-editor/string-editor";
import { TextEditor } from "../text-editor/text-editor";
import { resolveSchema } from "./schema-resolver";
import { ZodEnumFieldEditor } from "./zod-enum-field-editor/zod-enum-field-editor";
import { ZodObjectFieldEditor } from "./zod-object-field-editor/zod-object-field-editor";
import { ZodUnionFieldEditor } from "./zod-union-field-editor/zod-union-field-editor";

@Component({
  imports: [
    ArrayFormValueControl,
    ArrayItemTemplate,
    Datepicker,
    FieldErrors,
    FormField,
    forwardRef(() => ZodObjectFieldEditor),
    JsonPipe,
    LinkEditor,
    NumberEditor,
    ReferenceSelect,
    StringEditor,
    TextEditor,
    TranslocoPipe,
    ZodEnumFieldEditor,
    ZodUnionFieldEditor,
  ],
  selector: "mex-zod-field-editor",
  styleUrl: "./zod-field-editor.scss",
  templateUrl: "./zod-field-editor.html",
})
/**
 * Component to render any zod schmea as input editor.
 */
export class ZodFieldEditor<
  T extends z.ZodType,
  TNullable extends boolean = false,
> extends NullableFormValueControl<z.infer<T>, TNullable> {
  readonly schema = input.required<T>();

  protected resolvedSchema = computed(() => {
    const field = this.field();
    const schema = this.schema();
    return field !== null
      ? resolveSchema(schema, field as Field<z.infer<T>>)
      : { $type: "unknown" as const, schema };
  });
  protected createEmptyItem(elementSchema: z.ZodType) {
    return () => createEmptyValue(elementSchema);
  }

  protected readonly activeFocusContol = viewChild<
    FormValueControl<unknown> | ElementRef<HTMLElement>
  >("focusControl");

  focus(options?: FocusOptions) {
    const target = this.activeFocusContol();
    if (target) {
      if (target instanceof ElementRef) {
        target.nativeElement.focus(options);
      } else if (target.focus) {
        target.focus(options);
      }
    }
  }
}
