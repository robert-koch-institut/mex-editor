import type { ElementRef } from "@angular/core";
import { Component, computed, viewChild } from "@angular/core";
import type { SchemaPathTree } from "@angular/forms/signals";
import { type FieldTree, FormField, validateStandardSchema } from "@angular/forms/signals";
import { MatFormField, MatLabel, MatSuffix } from "@angular/material/form-field";
import { MatInput } from "@angular/material/input";
import { TranslocoDirective } from "@jsverse/transloco";

import { FieldErrors } from "../../field-errors/field-errors";
import { type TextFormModel, TextFormModelSchema } from "../../models";
import type { TextLanguage } from "../../models/generated/shared";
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
  // protected readonly valueField = computed((): FieldTree<string> => {
  //   this.value();
  //   const outer: FieldTree<string> = this.tree().value;
  //   return outer ?? this.placeholderForm.value;
  // });
  // protected readonly languageField = computed((): FieldTree<TextLanguage | null> => {
  //   this.value();
  //   const outer: FieldTree<TextLanguage | null> = this.tree().language;
  //   return outer ?? this.placeholderForm.language;
  // });
  protected readonly valueField = computed((): FieldTree<string> => {
    this.value();
    const outer = this.childField("value") as FieldTree<string> | undefined;
    return outer ?? this.placeholderForm.value;
  });
  protected readonly languageField = computed((): FieldTree<TextLanguage | null> => {
    this.value();
    const outer = this.childField("language") as FieldTree<TextLanguage | null> | undefined;
    return outer ?? this.placeholderForm.language;
  });

  protected readonly language = computed(
    () => this.value()?.language ?? this.placeholder().language ?? null,
  );

  protected override areEqual(left: TextFormModel, right: TextFormModel): boolean {
    return left.value === right.value && left.language === right.language;
  }
  protected override createEmpty(): TextFormModel {
    return {
      value: "",
      language: null,
    };
  }

  protected override initializeForm(path: SchemaPathTree<TextFormModel>): void {
    super.initializeForm(path);
    validateStandardSchema(path, TextFormModelSchema);
  }

  private readonly focusInput = viewChild.required<ElementRef<HTMLInputElement>>("focusInput");
  focus(options?: FocusOptions): void {
    this.focusInput().nativeElement.focus(options);
  }

  protected selectLanguage(language: TextLanguage | null): void {
    this.updateValue({ value: this.valueField()().value(), language }, this.nullable());
    this.touch.emit();
  }
}
