import { Component, computed, effect, input, output, untracked } from "@angular/core";
import { MatIconButton } from "@angular/material/button";
import { MatMenu, MatMenuItem, MatMenuTrigger } from "@angular/material/menu";
import { TranslocoPipe } from "@jsverse/transloco";

import type { TextLanguage } from "../../../models/generated/shared";
import { TextLanguageSchema } from "../../../models/generated/shared";
import type { MaybeNull } from "../../nullable-form-value-control";

@Component({
  imports: [MatIconButton, MatMenu, MatMenuItem, MatMenuTrigger, TranslocoPipe],
  selector: "mex-text-language-menu",
  styleUrl: "./text-language-menu.scss",
  templateUrl: "./text-language-menu.html",
})
/**
 * Component to select a text language with a drop down menu..
 */
export class TextLanguageMenu<TNullable extends boolean = false> {
  readonly language = input.required<MaybeNull<TextLanguage, TNullable>>();
  readonly nullable = input(false as TNullable);
  readonly languageSelected = output<MaybeNull<TextLanguage, TNullable>>();

  readonly options = computed(() => {
    const options: { value: MaybeNull<TextLanguage, TNullable>; labelKey: string }[] = [
      ...Object.values(TextLanguageSchema.def.entries).map((x) => ({
        value: x as MaybeNull<TextLanguage, TNullable>,
        labelKey: `language.${x}`,
      })),
      ...(this.nullable()
        ? [{ value: null as MaybeNull<TextLanguage, TNullable>, labelKey: "language.none" }]
        : []),
    ];
    return options;
  });
  readonly disabled = input<boolean>(false);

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
