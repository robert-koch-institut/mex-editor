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
import { MatInput } from "@angular/material/input";
import { TranslocoDirective } from "@jsverse/transloco";

import { FieldErrors } from "../field-errors/field-errors";
import type { LinkFormModel } from "../models";
import type { LinkLanguage } from "../models/generated/shared";
import type { MaybeNull } from "../nullable-form-value-control";
import { NullableFormValueControl } from "../nullable-form-value-control";
import { NullableStringAccessor } from "../zod-field-editor/null-accessor";
import { LinkLanguageMenu } from "./link-language-menu/link-language-menu";

@Component({
  selector: "mex-link-editor",
  imports: [
    FieldErrors,
    FormField,
    LinkLanguageMenu,
    MatFormFieldModule,
    MatInput,
    NullableStringAccessor,
    TranslocoDirective,
  ],
  templateUrl: "./link-editor.html",
  styleUrl: "./link-editor.scss",
})
/**
 * Component to edit link objects.
 */
export class LinkEditor<TNullable extends boolean = false> extends NullableFormValueControl<
  LinkFormModel,
  TNullable
> {
  readonly disabled = input(false);
  readonly readonly = input(false);
  readonly touch = output<void>();

  private readonly formField = inject(FormField<LinkFormModel | null>);
  private readonly tree = computed(() => {
    const field = this.formField.field() as Field<LinkFormModel, string>;
    return field().fieldTree as FieldTree<LinkFormModel, string, "writable">;
  });

  private readonly placeholder = signal<{ url: string; title: string | null }>({
    url: "",
    title: null,
  });
  private readonly placeholderForm = form(this.placeholder, (path) => {
    disabled(path, { when: () => this.disabled() });
    readonly(path, { when: () => this.readonly() });
  });

  protected readonly urlField = computed((): FieldTree<string> => {
    this.value();
    const outer: FieldTree<string> | undefined = this.tree().url;
    return outer ?? this.placeholderForm.url;
  });
  protected readonly titleField = computed((): FieldTree<string | null | undefined> => {
    this.value();
    const outer: FieldTree<string | null | undefined> | undefined = this.tree().title;
    return outer ?? this.placeholderForm.title;
  });
  protected readonly languageField = computed(
    (): FieldTree<LinkLanguage | null | undefined> | undefined => {
      this.value();
      return this.tree().language;
    },
  );

  protected readonly language = computed(() => this.value()?.language ?? null);

  private readonly focusInput = viewChild.required<ElementRef<HTMLInputElement>>("focusInput");

  private hadContent = false;

  constructor() {
    super();
    // The user typed into a placeholder: write it into the object. The input then moves to its sub-field.
    effect(() => {
      const draft = this.placeholder();
      if (draft.url === "" && draft.title === null) return;
      untracked(() => {
        const current = this.value();
        this.value.set({
          ...current,
          url: draft.url !== "" ? draft.url : (current?.url ?? ""),
          title: draft.title ?? current?.title ?? null,
          language: current?.language ?? null,
        });
        this.placeholder.set({ url: "", title: null });
      });
    });

    // The user emptied the link: emit null (see TextEditor).
    effect(() => {
      const current = this.value();
      const empty =
        current === null ||
        (current.url === "" &&
          (current.title ?? null) === null &&
          (current.language ?? null) === null);
      if (!empty) {
        this.hadContent = true;
        return;
      }
      if (current !== null && this.hadContent && this.nullable()) {
        this.hadContent = false;
        untracked(() => this.value.set(null as MaybeNull<LinkFormModel, TNullable>));
      }
    });
  }

  focus(options?: FocusOptions): void {
    this.focusInput().nativeElement.focus(options);
  }

  protected selectLanguage(language: LinkLanguage | null): void {
    const current = this.value();
    this.value.set({
      ...current,
      url: current?.url ?? "",
      title: current?.title ?? null,
      language,
    });
    this.touch.emit();
  }
}
