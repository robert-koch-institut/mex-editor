import type { ElementRef } from "@angular/core";
import { Component, computed, viewChild } from "@angular/core";
import { type FieldTree, FormField } from "@angular/forms/signals";
import { MatFormField, MatLabel, MatSuffix } from "@angular/material/form-field";
import { MatInput } from "@angular/material/input";
import { TranslocoDirective } from "@jsverse/transloco";

import { FieldErrors } from "../../field-errors/field-errors";
import type { TextFormModel } from "../../models";
import type { TextLanguage } from "../../models/generated/shared";
import type { MaybeNull } from "../nullable-form-value-control";
import { ObjectFormValueControl } from "../object-form-value-control";
import { TextLanguageMenu } from "./text-language-menu/text-language-menu";

@Component({
  imports: [
    FieldErrors,
    FormField,
    MatFormField,
    MatInput,
    MatLabel,
    MatSuffix,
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
export class TextEditor<TNullable extends boolean = false> extends ObjectFormValueControl<
  TextFormModel,
  TNullable
> {
  protected readonly valueField = computed((): FieldTree<string> => {
    this.value();
    const outer: FieldTree<string> = this.tree().value;
    return outer ?? this.placeholderForm.value;
  });
  protected readonly languageField = computed((): FieldTree<TextLanguage | null> => {
    this.value();
    const outer: FieldTree<TextLanguage | null> = this.tree().language;
    return outer ?? this.placeholderForm.language;
  });

  protected readonly language = computed(
    () => this.value()?.language ?? this.placeholder().language ?? null,
  );

  protected override isEmpty(value: TextFormModel): boolean {
    return value.value === "" && value.language == null;
  }
  protected override createPlaceholder(): TextFormModel {
    return {
      value: "",
      language: null,
    };
  }
  protected override areEqual(
    value: MaybeNull<TextFormModel, TNullable>,
    placeholder: TextFormModel,
  ): boolean {
    if (value === null) {
      return this.isEmpty(placeholder);
    }
    return value.value === placeholder.value && value.language === placeholder.language;
  }
  protected override mergePlaceholder(
    current: MaybeNull<TextFormModel, TNullable>,
    placeholder: TextFormModel,
  ): TextFormModel {
    return {
      value: placeholder.value !== "" ? placeholder.value : (current?.value ?? ""),
      language: placeholder.language ?? current?.language ?? null,
    };
  }

  private readonly focusInput = viewChild.required<ElementRef<HTMLInputElement>>("focusInput");
  focus(options?: FocusOptions): void {
    this.focusInput().nativeElement.focus(options);
  }

  protected selectLanguage(language: TextLanguage | null): void {
    this.updateValue({ language }, this.nullable());
    this.touch.emit();
  }
}
