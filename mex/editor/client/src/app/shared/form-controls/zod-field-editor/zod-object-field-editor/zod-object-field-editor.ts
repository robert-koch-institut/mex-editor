import {
  Component,
  computed,
  effect,
  forwardRef,
  input,
  untracked,
  viewChild,
} from "@angular/core";
import type { SchemaPath, SchemaPathTree } from "@angular/forms/signals";
import { type FieldTree, FormField } from "@angular/forms/signals";
import type z from "zod";

import { Fieldset } from "../../../fieldset/fieldset";
import { validateZodSchema } from "../../../models/validate-zod-schema";
import { createEmptyValue, unwrapDetailed } from "../../../models/zod-util";
import { FieldCategoryPipe } from "../../../pipes/field-category-pipe";
import { ObjectFormValueControl } from "../../object-form-value-control";
import { checkIfValueMatchesObjectShape } from "../helper";
import { ZodFieldEditor } from "../zod-field-editor";

@Component({
  imports: [FieldCategoryPipe, Fieldset, FormField, forwardRef(() => ZodFieldEditor)],
  selector: "mex-zod-object-field-editor",
  styleUrl: "./zod-object-field-editor.scss",
  templateUrl: "./zod-object-field-editor.html",
})
/**
 * Component to render any zod object schema as input editor.
 */
export class ZodObjectFieldEditor<
  T extends z.ZodObject,
  TNullable extends boolean = false,
> extends ObjectFormValueControl<z.infer<T>, TNullable> {
  schema = input.required<T>();

  protected override tree = computed(() => {
    if (this.value() === null) {
      return this.placeholderForm().fieldTree as FieldTree<z.infer<T>, string, "writable">;
    }

    const field = this.field();
    const state = field();
    return state.fieldTree as FieldTree<z.infer<T>, string, "writable">;
  });

  protected readonly entries = computed(() => {
    const shape = this.schema().shape;
    const placeholderTree = this.placeholderForm().fieldTree as FieldTree<
      z.infer<T>,
      string,
      "writable"
    >;

    return Object.entries(shape).map(([key, schema]) => {
      // The own field can be missing for one change detection pass, see childField.
      const own = this.childField(key as keyof z.infer<T> & string) as
        (typeof placeholderTree)[string] | undefined;
      return {
        key,
        schema,
        field: (own ?? placeholderTree[key])!,
        nullable: unwrapDetailed(schema).nullable,
      };
    });
  });

  constructor() {
    super();
    effect(() => {
      const schema = this.schema();
      untracked(() => {
        const value = this.value();
        const matching = checkIfValueMatchesObjectShape(schema, value);
        if (!matching) {
          this.updateValue(this.createEmpty(), this.nullable());
        }
      });
    });
  }

  protected override initializeForm(path: SchemaPathTree<z.infer<T>>): void {
    super.initializeForm(path);
    validateZodSchema(
      path as SchemaPath<unknown>,
      () => this.schema(),
      () => this.value() !== null,
    );
  }

  protected override areEqual(left: z.infer<T>, right: z.infer<T>): boolean {
    return JSON.stringify(left) === JSON.stringify(right);
  }
  protected override createEmpty() {
    return createEmptyValue(this.schema());
  }

  protected readonly focusControl = viewChild.required("focusControl", { read: ZodFieldEditor });

  override focus(options?: FocusOptions): void {
    this.focusControl().focus(options);
  }
}
