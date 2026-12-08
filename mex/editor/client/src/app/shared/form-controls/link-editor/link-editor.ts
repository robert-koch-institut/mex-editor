import type { ElementRef } from "@angular/core";
import { Component, computed, viewChild } from "@angular/core";
import type { FieldTree } from "@angular/forms/signals";
import { FormField } from "@angular/forms/signals";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInput } from "@angular/material/input";
import { TranslocoDirective } from "@jsverse/transloco";

import { FieldErrors } from "../../field-errors/field-errors";
import type { LinkFormModel } from "../../models";
import type { LinkLanguage } from "../../models/generated/shared";
import { NullableInput } from "../../nullable-input";
import type { MaybeNull } from "../nullable-form-value-control";
import { ObjectFormValueControl } from "../object-form-value-control";
import { LinkLanguageMenu } from "./link-language-menu/link-language-menu";

@Component({
  selector: "mex-link-editor",
  imports: [
    FieldErrors,
    FormField,
    LinkLanguageMenu,
    MatFormFieldModule,
    MatInput,
    NullableInput,
    TranslocoDirective,
  ],
  templateUrl: "./link-editor.html",
  styleUrl: "./link-editor.scss",
})
/**
 * Component to edit link objects.
 */
export class LinkEditor<TNullable extends boolean = false> extends ObjectFormValueControl<
  LinkFormModel,
  TNullable
> {
  protected readonly urlField = computed((): FieldTree<string> => {
    this.value();
    const outer: FieldTree<string> | undefined = this.tree().url;
    return outer ?? this.placeholderForm.url;
  });
  protected readonly titleField = computed((): FieldTree<string | null> => {
    this.value();
    const outer: FieldTree<string | null> = this.tree().title;
    return outer ?? this.placeholderForm.title;
  });
  protected readonly languageField = computed((): FieldTree<LinkLanguage | null> => {
    this.value();
    const outer: FieldTree<LinkLanguage | null> = this.tree().language;
    return outer ?? this.placeholderForm.language;
  });

  protected readonly language = computed(
    () => this.value()?.language ?? this.placeholder().language ?? null,
  );

  protected override isEmpty(value: LinkFormModel): boolean {
    return value.url === "" && value.title == null && value.language == null;
  }
  protected override areEqual(
    value: MaybeNull<LinkFormModel, TNullable>,
    placeholder: LinkFormModel,
  ) {
    if (value === null) {
      return this.isEmpty(placeholder);
    }
    return (
      value.title === placeholder.title &&
      value.url === placeholder.url &&
      value.language === placeholder.language
    );
  }

  protected override createPlaceholder() {
    return {
      url: "",
      title: null,
      language: null,
    };
  }

  protected override mergePlaceholder(
    current: MaybeNull<LinkFormModel, TNullable>,
    placeholder: LinkFormModel,
  ): LinkFormModel {
    return {
      url: placeholder.url !== "" ? placeholder.url : (current?.url ?? ""),
      title: placeholder.title ?? current?.title ?? null,
      language: placeholder.language ?? current?.language ?? null,
    };
  }

  private readonly focusInput = viewChild.required<ElementRef<HTMLInputElement>>("focusInput");
  focus(options?: FocusOptions): void {
    this.focusInput().nativeElement.focus(options);
  }

  protected selectLanguage(language: LinkLanguage | null): void {
    this.updateValue({ language }, this.nullable());
    this.touch.emit();
  }
}
