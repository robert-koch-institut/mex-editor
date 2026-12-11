import { computed, Directive, effect, signal, untracked } from "@angular/core";
import type { FieldTree, SchemaPath } from "@angular/forms/signals";
import { disabled, form, readonly } from "@angular/forms/signals";

import type { MaybeNull } from "./nullable-form-value-control";
import { NullableFormValueControl } from "./nullable-form-value-control";

@Directive()
/**
 * Base form value control for objects.
 *
 * ## Why a placeholder?
 *
 * A nullable control has `value === null` while nothing has been entered. In that state
 * there are no child fields to bind inputs to. The `placeholder` is a small draft
 * object with its own form (`placeholderForm`) that stands in for the missing
 * fields, so the inputs always have something to bind to and nothing the user types is lost.
 *
 * ## How value and placeholder sync
 *
 * Data only ever flows one way: placeholder -> value. The placeholder is never a
 * mirror of the value. It is empty (`createPlaceholder()`) except for the short moment
 * between a keystroke and the first effect.
 *
 * ```
 *   STATE A: empty                         STATE B: filled
 *   -----------------------------          -----------------------------
 *   value        = null                    value        = { ...fields }
 *   placeholder  = empty draft             placeholder  = empty draft
 *   inputs bind to placeholderForm         inputs bind to tree() of value
 *
 *
 *      STATE A                                             STATE B
 *   +-------------+   user types into an input    +-------------------+
 *   | value: null | ----------------------------> | placeholder:      |
 *   | draft: empty|                               |   { url: "x", .. }|
 *   +-------------+                               +---------+---------+
 *          ^                                                |
 *          |                                                | effect 1:
 *          |                                                | !isEmpty(draft)
 *          |                                                v
 *          |                                      +-------------------+
 *          |                                      | value = merge-    |
 *          |                                      |  Placeholder(     |
 *          |                                      |   value, draft)   |
 *          |                                      | draft = empty     |
 *          |                                      +---------+---------+
 *          |                                                |
 *          |   effect 2:                                    v
 *          |   nullable && isEmpty(value)         +-------------------+
 *          +------------------------------------- | value: { fields } |
 *             value = null  (user cleared all)    | draft: empty      |
 *                                                 +-------------------+
 * ```
 *
 * 1. **Effect 1 (draft -> value):** as soon as the draft is not empty, it is merged
 *    into the current value via `mergePlaceholder` and the draft is reset.
 * 2. **Effect 2 (normalize to null):** if `nullable` is enabled and the value is an empty
 *    object, it is replaced by `null`. This also runs when `nullable` changes later.
 *
 * ## What subclasses provide
 *
 * - `isEmpty`: when is an object considered empty?
 * - `createPlaceholder`: the empty draft.
 * - `mergePlaceholder`: how draft and current value are combined.
 */
export abstract class ObjectFormValueControl<
  T extends object,
  TNullable extends boolean = false,
> extends NullableFormValueControl<T, TNullable> {
  protected readonly tree = computed(() => {
    return this.field()().fieldTree as FieldTree<T>;
  });

  protected abstract isEmpty(value: T): boolean;
  protected abstract createPlaceholder(): T;
  protected abstract areEqual(value: MaybeNull<T, TNullable>, placeholder: T): boolean;

  /**
   * Combines the draft with the current value (which may be null).
   * Fields the draft filled in win, all other fields keep their current value.
   */
  protected abstract mergePlaceholder(current: MaybeNull<T, TNullable>, placeholder: T): T;

  protected readonly placeholder = signal<T>(this.createPlaceholder());
  protected readonly placeholderForm = form(this.placeholder, (path) => {
    disabled(path as SchemaPath<unknown>, { when: () => this.disabled() });
    readonly(path as SchemaPath<unknown>, { when: () => this.readonly() });
  });

  constructor() {
    super();

    // Effect 1: move the draft from the placeholder into the real value.
    effect(() => {
      const draft = this.placeholder();
      if (this.isEmpty(draft)) return;

      untracked(() => {
        const merged = this.mergePlaceholder(this.value(), draft);
        this.value.set(merged as MaybeNull<T, TNullable>);
        this.placeholder.set(this.createPlaceholder());
      });
    });

    // Effect 2: with nullable enabled, an empty object is represented as null.
    effect(() => {
      const nullable = this.nullable(); // always tracked, so changes re-run the check
      const current = this.value();
      if (!nullable || current === null || !this.isEmpty(current)) return;

      untracked(() => this.value.set(null as MaybeNull<T, TNullable>));
    });
  }

  protected updateValue(value: MaybeNull<Partial<T>, TNullable>, nullable: boolean) {
    if (value === null && nullable) {
      this.value.set(null as MaybeNull<T, TNullable>);
    } else {
      // Start from the empty draft so that a null value does not yield a partial object
      const current = { ...this.createPlaceholder(), ...this.value(), ...value } as T;
      const update = this.isEmpty(current) && nullable ? null : current;
      this.value.set(update as MaybeNull<T, TNullable>);
    }
  }
}
