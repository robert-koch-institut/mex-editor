import type { ElementRef } from "@angular/core";
import {
  Component,
  computed,
  forwardRef,
  input,
  linkedSignal,
  signal,
  viewChild,
} from "@angular/core";
import { FormField } from "@angular/forms/signals";
import { MatFormField, MatLabel } from "@angular/material/form-field";
import { MatOption, MatSelect } from "@angular/material/select";
import { translateSignal, TranslocoPipe } from "@jsverse/transloco";
import type z from "zod";

import { createEmptyValue, unwrapDetailed } from "../../../models/zod-util";
// import type { MaybeNull } from "../../nullable-form-value-control";
import type { MaybeNull } from "../../nullable-form-value-control";
import { NullableFormValueControl } from "../../nullable-form-value-control";
import { checkIfValueMatchesObjectShape } from "../helper";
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

  private readonly nullOptionLabel = translateSignal("zod-union-field-editor.type-select.null");
  protected readonly options = computed(() => {
    const nullable = this.nullable();
    const options = this.schema().options.map((x, i) => {
      const optionType = x as z.ZodType;
      return { value: optionType, label: optionType.meta()?.title ?? `Option ${i + 1}` };
    });
    return nullable ? [{ value: null, label: this.nullOptionLabel() }, ...options] : options;
  });

  protected readonly userSchema = signal<z.ZodType | null>(null);

  protected readonly selectedSchema = linkedSignal(() => {
    const options = this.options();
    const value = this.value();
    const userSchema = this.userSchema();

    if (userSchema) {
      console.log("RETURN USER", userSchema);
      return userSchema;
    }
    const result = options.find((x) => x.value && checkIfValueMatchesObjectShape(x.value, value));
    console.log("UNION :: selectedSchema", result, "for", value);
    return result?.value ?? null;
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

  changeSchema(schemaUpdate: z.ZodType | null) {
    console.log("UNION :: changeSchema", schemaUpdate);

    this.userSchema.set(schemaUpdate);
    this.value.set(
      (schemaUpdate ? createEmptyValue(schemaUpdate) : null) as MaybeNull<z.infer<T>, TNullable>,
    );
    // this.selectedSchema.set(schemaUpdate);
  }

  constructor() {
    super();
    // const updateValue = (schema: null | z.ZodType, nullable: boolean) => {
    //   untracked(() => {
    //     const value = this.value();
    //     if (schema == null) {
    //       this.value.set(null as MaybeNull<z.infer<T>, TNullable>);
    //     } else if (!this.checkIfValueMatchesObjectShape(schema, value)) {
    //       const update = nullable ? null : createEmptyValue(schema);
    //       // if (value !== null && update !== null) {
    //       if (value !== null) {
    //         for (const sym of Object.getOwnPropertySymbols(value)) {
    //           (update as Record<PropertyKey, unknown>)[sym] = (
    //             value as Record<PropertyKey, unknown>
    //           )[sym];
    //         }
    //       }
    //       // }

    //       this.value.set(update as MaybeNull<z.infer<T>, TNullable>);
    //     }
    //   });
    // };
    // effect(() => {
    //   const selectedSchema = this.selectedSchema();
    //   const selectedSchemaNullable = this.selectedSchemaNullable();
    //   updateValue(selectedSchema, selectedSchemaNullable);
    // });
    // effect(() => {
    //   const userSelection = this.userSchema();
    //   updateValue(userSelection, this.nullable());
    // });
  }

  protected readonly activeFocusContol = viewChild<ElementRef<HTMLElement>>("focusControl");

  override focus(options?: FocusOptions): void {
    this.activeFocusContol()?.nativeElement.focus(options);
  }
}
