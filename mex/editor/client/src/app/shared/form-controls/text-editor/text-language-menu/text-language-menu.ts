import { Component, computed, effect, inject, input, output, untracked } from "@angular/core";
import { MatIconButton } from "@angular/material/button";
import { MatMenu, MatMenuItem, MatMenuTrigger } from "@angular/material/menu";
import { translateSignal } from "@jsverse/transloco";

import { OptionLookups } from "../../../../core/api/option-lookups.service";
import type { TextLanguage } from "../../../models/generated/shared";
import type { MaybeNull } from "../../nullable-form-value-control";

@Component({
  imports: [MatIconButton, MatMenu, MatMenuItem, MatMenuTrigger],
  selector: "mex-text-language-menu",
  styleUrl: "./text-language-menu.scss",
  templateUrl: "./text-language-menu.html",
})
/**
 * Component to select a text language with a drop down menu..
 */
export class TextLanguageMenu<TNullable extends boolean = false> {
  private readonly optionLookups = inject(OptionLookups);
  private readonly nullLanguageLabel = translateSignal("language.none");

  readonly nullable = input(false as TNullable);
  readonly disabled = input<boolean>(false);
  readonly language = input.required<MaybeNull<TextLanguage, TNullable>>();
  readonly languageSelected = output<MaybeNull<TextLanguage, TNullable>>();

  readonly options = computed(() => {
    return [
      ...(this.nullable()
        ? [{ value: null as MaybeNull<TextLanguage, TNullable>, label: this.nullLanguageLabel() }]
        : []),
      ...this.optionLookups.textLanguageOptions(),
    ];
  });

  constructor() {
    // ensure value is always part of options.
    effect(() => {
      const current = this.language();
      const options = this.options();
      const found = options.find((x) => x.value === current);
      if (!found) {
        const newOption = this.nullable() ? options.find((x) => x.value === null) : options.at(0);
        if (newOption !== undefined) {
          untracked(() =>
            this.languageSelected.emit(newOption.value as MaybeNull<TextLanguage, TNullable>),
          );
        }
      }
    });
  }

  onLanguageSelected(value: MaybeNull<TextLanguage, TNullable>) {
    this.languageSelected.emit(value as MaybeNull<TextLanguage, TNullable>);
  }
}
