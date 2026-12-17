import { Directive, effect, input, untracked } from "@angular/core";
import type z from "zod";

import { createEmptyValue, unwrapDetailed } from "../models/zod-util";
import type { MaybeNull } from "./nullable-form-value-control";
import { NullableFormValueControl } from "./nullable-form-value-control";
import { checkIfValueMatchesObjectShape } from "./zod-field-editor/helper";

@Directive()
/**
 * Base form value control for controls that are driven by a zod schema.
 *
 * Besides the `schema` input it keeps the value in sync with the schema: as soon as the schema
 * changes and the current value does not fit the new schema anymore, a new valid value is emitted
 * (`null` for a nullable control, the empty value of the schema otherwise). The initial value is
 * never touched, only a change of the schema triggers this.
 *
 * Subclasses can customize this by overriding {@link fitsSchema}, {@link createEmptyValueFor} and
 * {@link onSchemaChange}.
 */
export abstract class ZodFormValueControl<
  TSchema extends z.ZodType,
  TNullable extends boolean = false,
  TValue = z.infer<TSchema>,
> extends NullableFormValueControl<TValue, TNullable> {
  readonly schema = input.required<TSchema>();

  constructor() {
    super();

    let previous: TSchema | undefined;
    effect(() => {
      const schema = this.schema();
      untracked(() => {
        const changed = previous !== undefined && previous !== schema;
        previous = schema;
        if (changed) {
          this.handleSchemaChange(schema);
        }
      });
    });
  }

  /**
   * Called on every schema change, before the current value is checked.
   * Use it to reset state that belongs to the previous schema.
   */
  protected onSchemaChange(): void {
    // nothing to do by default
  }

  /**
   * Whether a non-null value is still valid for the given schema.
   * Defaults to a check of the shape, ignoring refinements like a minimal length.
   * @param schema The new schema.
   * @param value The current value.
   * @returns True if the value can stay.
   */
  protected fitsSchema(schema: TSchema, value: unknown): boolean {
    return checkIfValueMatchesObjectShape(schema, value);
  }

  /**
   * Creates the value to emit if the current value does not fit the new schema.
   * @param schema The new schema.
   * @param nullable Whether the control is nullable.
   * @returns `null` for a nullable control, otherwise the empty value of the schema.
   */
  protected createEmptyValueFor(schema: TSchema, nullable: boolean): MaybeNull<TValue, TNullable> {
    return (nullable ? null : createEmptyValue(schema)) as MaybeNull<TValue, TNullable>;
  }

  private handleSchemaChange(schema: TSchema): void {
    this.onSchemaChange();
    const nullable = this.nullable();
    const value = this.value();
    const fits =
      value === null ? nullable || unwrapDetailed(schema).nullable : this.fitsSchema(schema, value);
    if (!fits) {
      this.value.set(this.createEmptyValueFor(schema, nullable));
    }
  }
}
