import { Component, computed, effect, input, output, untracked } from "@angular/core";
import { MatIconButton } from "@angular/material/button";
import { MatMenu, MatMenuItem, MatMenuTrigger } from "@angular/material/menu";
import { TranslocoPipe } from "@jsverse/transloco";

import { type LinkLanguage, LinkLanguageSchema } from "../../../models/generated/shared";
import type { MaybeNull } from "../../nullable-form-value-control";

@Component({
  selector: "mex-link-language-menu",
  imports: [MatIconButton, MatMenu, MatMenuItem, MatMenuTrigger, TranslocoPipe],
  templateUrl: "./link-language-menu.html",
  styleUrl: "./link-language-menu.scss",
})
/**
 * Component to select a link language with a drop down menu.
 */
export class LinkLanguageMenu<TNullable extends boolean = false> {
  readonly language = input.required<MaybeNull<LinkLanguage, TNullable>>();
  readonly nullable = input(false as TNullable);
  readonly languageSelected = output<MaybeNull<LinkLanguage, TNullable>>();

  readonly options = computed(() => {
    const options: { value: MaybeNull<LinkLanguage, TNullable>; labelKey: string }[] = [
      ...Object.values(LinkLanguageSchema.def.entries).map((x) => ({
        value: x as MaybeNull<LinkLanguage, TNullable>,
        labelKey: `language.${x}`,
      })),
      ...(this.nullable()
        ? [{ value: null as MaybeNull<LinkLanguage, TNullable>, labelKey: "language.none" }]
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
            this.languageSelected.emit(newOption.value as MaybeNull<LinkLanguage, TNullable>),
          );
        }
      }
    });
  }

  onLanguageSelected(value: MaybeNull<LinkLanguage, TNullable>) {
    this.languageSelected.emit(value as MaybeNull<LinkLanguage, TNullable>);
  }
}
