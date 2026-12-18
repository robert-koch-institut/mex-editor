import { NgTemplateOutlet } from "@angular/common";
import { ElementRef } from "@angular/core";
import {
  Component,
  computed,
  contentChild,
  Directive,
  effect,
  inject,
  input,
  linkedSignal,
  TemplateRef,
  untracked,
  viewChild,
} from "@angular/core";
import type { Field, FieldTree } from "@angular/forms/signals";
import { MatIconButton } from "@angular/material/button";
import { MatIcon } from "@angular/material/icon";

import type { MaybeNull } from "../nullable-form-value-control";
import { NullableFormValueControl } from "../nullable-form-value-control";

/**
 * Typed context for each item inside the array-form-value-control.
 */
export interface ArrayItemContext<T> {
  $implicit: FieldTree<T>;
  field: FieldTree<T>;
  value: T;
  index: number;
  first: boolean;
  last: boolean;
}

@Directive({ selector: "ng-template[mexArrayItem]" })
/**
 * Directive to ensure correct typing in array template.
 */
export class ArrayItemTemplate<T, TNullable extends boolean = false> {
  /** Only a type hint for the template type checker. Pass the same field as on the host. */
  readonly mexArrayItem = input.required<Field<MaybeNull<T[], TNullable>>>();
  readonly template = inject<TemplateRef<ArrayItemContext<MaybeNull<T, TNullable>>>>(TemplateRef);

  static ngTemplateContextGuard<T>(
    _dir: ArrayItemTemplate<T>,
    _ctx: unknown,
  ): _ctx is ArrayItemContext<T> {
    return true;
  }
}

@Component({
  selector: "mex-array-form-value-control",
  imports: [MatIcon, MatIconButton, NgTemplateOutlet],
  templateUrl: "./array-form-value-control.html",
  styleUrl: "./array-form-value-control.scss",
})
/**
 * Generic control to add and remove items from an array.
 */
export class ArrayFormValueControl<
  T,
  TNullable extends boolean = false,
> extends NullableFormValueControl<MaybeNull<T, boolean>[], TNullable> {
  readonly createItem = input.required<() => MaybeNull<T, boolean>>();
  readonly minItems = input(0);
  readonly maxItems = input<number | undefined>(undefined);
  readonly reorderable = input(false);

  protected readonly itemTemplate =
    contentChild.required<ArrayItemTemplate<MaybeNull<T, boolean>>>(ArrayItemTemplate);
  protected readonly tree = computed(() => this.field() as FieldTree<MaybeNull<T, boolean>[]>);

  constructor() {
    super();
    effect(() => {
      const nullable = this.nullable();
      untracked(() => {
        const value = this.value();
        if (!nullable && value === null) {
          this.value.set([]);
        } else if (nullable && value !== null && value.length === 0) {
          this.value.set(null as MaybeNull<T[], TNullable>);
        }
      });
    });
  }

  // --- Stable row ids (so views and focus survive remove/move) ---
  private nextId = 0;
  private readonly ids = linkedSignal<number, number[]>({
    source: () => this.value()?.length ?? 0,
    computation: (len, prev) => {
      const ids = prev?.value ?? [];
      if (ids.length === len) return ids;
      if (ids.length > len) return ids.slice(0, len);
      return [...ids, ...Array.from({ length: len - ids.length }, () => this.nextId++)];
    },
  });

  protected readonly rows = computed(() => {
    const items = this.value();
    const tree = this.tree();
    const ids = this.ids();
    return ids.map((id, index) => {
      const field = tree[index] as unknown as FieldTree<MaybeNull<T, boolean>>;
      const context: ArrayItemContext<MaybeNull<T, boolean>> = {
        $implicit: field,
        field,
        value: (items ? (items[index] as T) : null) as MaybeNull<T, boolean>,
        index,
        first: index === 0,
        last: index === ids.length - 1,
      };
      return { id, context };
    });
  });

  protected readonly editable = computed(() => !this.disabled() && !this.readonly());
  protected readonly canAdd = computed(() => {
    const max = this.maxItems();
    return this.editable() && (max === undefined || (this.value()?.length ?? 0) < max);
  });
  protected readonly canRemove = computed(
    () => this.editable() && (this.value()?.length ?? 0) > this.minItems(),
  );

  protected add(): void {
    if (!this.canAdd()) return;
    const item = this.createItem()();
    this.ids.update((ids) => [...ids, this.nextId++]);
    this.value.update((arr) => [...(arr ?? []), item]);

    // if its already touched, mark new added fields also as touched
    if (this.formField.state().touched()) {
      const t = this.tree();
      const lastItem = t[t.length - 1];
      if (lastItem) {
        lastItem().markAsTouched();
      }
    }
  }

  protected remove(index: number): void {
    if (this.value() == null || !this.canRemove()) return;
    this.ids.update((ids) => ids.filter((_, i) => i !== index));
    this.value.update((arr) => {
      const filteredArray = (arr ?? []).filter((_, i) => i !== index);
      const update = filteredArray.length === 0 && this.nullable() ? null : filteredArray;
      return update as MaybeNull<T[], TNullable>;
    });
  }

  protected move(index: number, delta: -1 | 1): void {
    const value = this.value();
    if (value) {
      const target = index + delta;
      if (!this.editable() || target < 0 || target >= value.length) return;
      this.ids.update((ids) => swap(ids, index, target));
      this.value.update((arr) => swap(arr!, index, target));
    }
  }

  protected readonly focusElement = viewChild("focusElement", { read: ElementRef<HTMLElement> });
  override focus(options?: FocusOptions): void {
    this.focusElement()?.nativeElement.focus(options);
  }
}

function swap<U>(arr: readonly U[], a: number, b: number): U[] {
  const next = [...arr];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}
