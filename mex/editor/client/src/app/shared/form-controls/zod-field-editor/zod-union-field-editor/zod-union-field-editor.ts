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
import { TranslocoPipe } from "@jsverse/transloco";
import type z from "zod";

import { createEmptyValue } from "../../../models/zod-util";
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

  protected readonly options = computed(() =>
    this.schema().options.map((x, i) => {
      const optionType = x as z.ZodType;
      return { value: optionType, label: optionType.meta()?.title ?? `Option ${i + 1}` };
    }),
  );

  protected readonly selectedSchema = linkedSignal(() => this.options().at(0)?.value ?? null);

  constructor() {
    super();
    effect(() => {
      const currentSchema = this.selectedSchema();
      const update = currentSchema ? createEmptyValue(currentSchema) : null;
      untracked(() => this.value.set(update as MaybeNull<z.infer<T>, TNullable>));
    });
  }

  protected readonly activeFocusContol = viewChild<ElementRef<HTMLElement>>("focusControl");

  override focus(options?: FocusOptions): void {
    this.activeFocusContol()?.nativeElement.focus(options);
  }
}
