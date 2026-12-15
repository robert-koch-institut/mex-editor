import type { ElementRef } from "@angular/core";
import {
  Component,
  computed,
  effect,
  forwardRef,
  input,
  linkedSignal,
  untracked,
  viewChild,
} from "@angular/core";
import { FormField } from "@angular/forms/signals";
import { MatFormField, MatLabel } from "@angular/material/form-field";
import { MatOption, MatSelect } from "@angular/material/select";
import { translateSignal, TranslocoPipe } from "@jsverse/transloco";
import type z from "zod";

import { createEmptyValue, unwrapDetailed } from "../../../models/zod-util";
import type { MaybeNull } from "../../nullable-form-value-control";
import { NullableFormValueControl } from "../../nullable-form-value-control";
import { ZodFieldEditor } from "../zod-field-editor";

@Component({
  imports: [
    FormField,
    forwardRef(() => ZodFieldEditor),
    MatFormField,
    MatLabel,
    MatOption,
    MatSelect,
    TranslocoPipe,
  ],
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

  private readonly nullLookupLabel = translateSignal("select.none-option");
  protected readonly options = computed(() => {
    const nullable = this.nullable();
    const options = this.schema().options.map((x, i) => {
      const optionType = x as z.ZodType;
      return { value: optionType, label: optionType.meta()?.title ?? `Option ${i + 1}` };
    });
    return nullable ? [{ value: null, label: this.nullLookupLabel() }, ...options] : options;
  });

  protected readonly selectedSchema = linkedSignal(() => {
    return this.options().at(0)?.value ?? null;
  });

  protected readonly selectedSchemaNullable = computed(() => {
    {
      if (this.nullable()) {
        return true;
      }
      const selectedSchema = this.selectedSchema();
      return selectedSchema === null ? true : unwrapDetailed(selectedSchema).nullable;
    }
  });

  constructor() {
    super();
    effect(() => {
      const currentSchema = this.selectedSchema();
      const currentSchemaNullable = this.selectedSchemaNullable();
      const update =
        currentSchema && !currentSchemaNullable ? createEmptyValue(currentSchema) : null;
      untracked(() => this.value.set(update as MaybeNull<z.infer<T>, TNullable>));
    });
  }

  protected readonly activeFocusContol = viewChild<ElementRef<HTMLElement>>("focusControl");

  override focus(options?: FocusOptions): void {
    this.activeFocusContol()?.nativeElement.focus(options);
  }
}
