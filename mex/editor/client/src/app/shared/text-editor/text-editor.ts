import type { ElementRef } from "@angular/core";
import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import type { Field, FieldTree } from "@angular/forms/signals";
import { disabled, form, FormField, readonly } from "@angular/forms/signals";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { TranslocoDirective } from "@jsverse/transloco";

import { FieldErrors } from "../field-errors/field-errors";
import { MexErrorStateMatcher } from "../mex-error-state-matcher";
import type { TextFormModel } from "../models";
import type { TextLanguage } from "../models/generated/shared";
import type { MaybeNull } from "../nullable-form-value-control";
import { NullableFormValueControl } from "../nullable-form-value-control";
import { TextLanguageMenu } from "./text-language-menu/text-language-menu";

@Component({
  imports: [
    FieldErrors,
    FormField,
    MatFormFieldModule,
    MatInputModule,
    TextLanguageMenu,
    TranslocoDirective,
  ],
  selector: "mex-text-editor",
  styleUrl: "./text-editor.scss",
  templateUrl: "./text-editor.html",
})
/**
 * Component to edit text objects.
 */
export class TextEditor<TNullable extends boolean = false> extends NullableFormValueControl<
  TextFormModel,
  TNullable
> {
  readonly disabled = input(false);
  readonly readonly = input(false);
  readonly touch = output<void>();

  readonly errorStateMatcher = new MexErrorStateMatcher();

  private readonly formField = inject(FormField<TextFormModel | null>);

  private readonly tree = computed(() => {
    const field = this.formField.field() as Field<TextFormModel, string>;
    return field().fieldTree as FieldTree<TextFormModel, string, "writable">;
  });

  private readonly placeholder = signal({ value: "" });
  private readonly placeholderForm = form(this.placeholder, (path) => {
    disabled(path, { when: () => this.disabled() });
    readonly(path, { when: () => this.readonly() });
  });

  // Sub-fields appear and disappear with the value. Property access on a field tree is not
  // reactive, so these computeds read `value()` to be re-evaluated when the value changes.
  // `FieldTree<Text>` says the sub-fields always exist, but they do not while the value is `null`.
  protected readonly valueField = computed((): FieldTree<string> => {
    this.value();
    const outer: FieldTree<string> | undefined = this.tree().value;
    return outer ?? this.placeholderForm.value;
  });
  protected readonly languageField = computed(
    (): FieldTree<TextLanguage | null | undefined> | undefined => {
      this.value();
      return this.tree().language;
    },
  );

  protected readonly language = computed(() => this.value()?.language ?? null);

  private readonly focusInput = viewChild.required<ElementRef<HTMLInputElement>>("focusInput");

  private hadContent = false;

  constructor() {
    super();
    // The user typed into the placeholder: create the object. The input then moves to its sub-field.
    effect(() => {
      const { value } = this.placeholder();
      if (value === "") return;
      untracked(() => {
        this.value.set({ ...this.value(), value, language: this.language() });
        this.placeholder.set({ value: "" });
      });
    });

    // The user emptied the object: emit null. Only after the user put content in, so a text that
    // was loaded empty stays untouched and the form stays pristine.
    effect(() => {
      const current = this.value();
      const empty =
        current === null || (current.value === "" && (current.language ?? null) === null);
      if (!empty) {
        this.hadContent = true;
        return;
      }
      if (current !== null && this.hadContent && this.nullable()) {
        this.hadContent = false;
        untracked(() => this.value.set(null as MaybeNull<TextFormModel, TNullable>));
      }
    });
  }

  focus(options?: FocusOptions): void {
    this.focusInput().nativeElement.focus(options);
  }

  protected selectLanguage(language: TextLanguage | null): void {
    // The spread keeps the identity marker that Signal Forms put on array items. A fresh object
    // literal would recreate the field of the item and reset its touched state.
    this.value.set({ ...this.value(), value: this.value()?.value ?? "", language });
    this.touch.emit();
  }
}
