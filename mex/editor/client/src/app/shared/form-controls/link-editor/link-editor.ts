import type { ElementRef } from "@angular/core";
import { Component, computed, viewChild } from "@angular/core";
import type { FieldTree, SchemaPathTree } from "@angular/forms/signals";
import { FormField, validateStandardSchema } from "@angular/forms/signals";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInput } from "@angular/material/input";
import { TranslocoDirective } from "@jsverse/transloco";

import { FieldErrors } from "../../field-errors/field-errors";
import { type LinkFormModel, LinkFormModelSchema } from "../../models";
import type { LinkLanguage } from "../../models/generated/shared";
import { NullableInput } from "../../nullable-input";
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
    const outer: FieldTree<string | null> | undefined = this.tree().title;
    return outer ?? this.placeholderForm.title;
  });
  protected readonly languageField = computed((): FieldTree<LinkLanguage | null> => {
    this.value();
    const outer: FieldTree<LinkLanguage | null> | undefined = this.tree().language;
    return outer ?? this.placeholderForm.language;
  });

  protected readonly language = computed(
    () => this.value()?.language ?? this.placeholder().language ?? null,
  );

  protected override areEqual(left: LinkFormModel, right: LinkFormModel): boolean {
    return left.url === right.url && left.title === right.title && left.language === right.language;
  }
  protected override createEmpty() {
    return {
      url: "",
      title: null,
      language: null,
    };
  }

  protected override initializeForm(path: SchemaPathTree<LinkFormModel>): void {
    super.initializeForm(path);
    validateStandardSchema(path, LinkFormModelSchema);
  }

  private readonly focusInput = viewChild.required<ElementRef<HTMLInputElement>>("focusInput");
  focus(options?: FocusOptions): void {
    this.focusInput().nativeElement.focus(options);
  }

  protected selectLanguage(language: LinkLanguage | null): void {
    this.updateValue(
      { title: this.titleField()().value(), url: this.urlField()().value(), language },
      this.nullable(),
    );
  }
}
