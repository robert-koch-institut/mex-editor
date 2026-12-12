import type { ElementRef, Signal } from "@angular/core";
import {
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { FormField } from "@angular/forms/signals";
import { MatFormField } from "@angular/material/form-field";
import { MatIcon } from "@angular/material/icon";
import { MatOption, MatSelect } from "@angular/material/select";
import { translateSignal, TranslocoPipe } from "@jsverse/transloco";
import type z from "zod";

import { ConceptLookups } from "../../../../core/api/concept-lookups.service";
import { ActivityTypeSchema } from "../../../models/generated/activity";
import {
  AccessRestrictionSchema,
  AnonymizationPseudonymizationSchema,
  DataProcessingStateSchema,
  FrequencySchema,
  HealthCategorySchema,
  LanguageSchema,
  LicenseSchema,
  PersonalDataSchema,
  PurposeSchema,
  ResourceCreationMethodSchema,
  ResourceTypeGeneralSchema,
} from "../../../models/generated/resource";
import type { LinkLanguage, TextLanguage } from "../../../models/generated/shared";
import {
  LinkLanguageSchema,
  TextLanguageSchema,
  ThemeSchema,
} from "../../../models/generated/shared";
import type { MaybeNull } from "../../nullable-form-value-control";
import { NullableFormValueControl } from "../../nullable-form-value-control";

/**
 * A type that might be an array.
 */
export type MaybeArray<T, TMultiple extends boolean = false> = TMultiple extends true ? T[] : T;

@Component({
  imports: [FormField, MatFormField, MatIcon, MatOption, MatSelect, TranslocoPipe],
  selector: "mex-zod-enum-field-editor",
  styleUrl: "./zod-enum-field-editor.scss",
  templateUrl: "./zod-enum-field-editor.html",
})
/**
 * Component to handle enum fields in the zod-field-editor.
 */
export class ZodEnumFieldEditor<
  T extends z.ZodEnum,
  TNullable extends boolean = false,
  TMultiple extends boolean = false,
> extends NullableFormValueControl<MaybeArray<z.infer<T>, TMultiple>, TNullable> {
  private readonly lookups = inject(ConceptLookups);
  private readonly nullLookupLabel = translateSignal("select.none-option");

  protected readonly focusControl =
    viewChild.required<ElementRef<HTMLInputElement>>("focusControl");

  readonly schema = input.required<T>();
  readonly multiple = input(false as TMultiple);

  protected readonly options = computed(() => {
    return this.getLookup(this.schema())();
  });

  private buildLanguageTranslations(): Record<TextLanguage | LinkLanguage, Signal<string>> {
    const allLanguages = new Set<TextLanguage | LinkLanguage>([
      ...TextLanguageSchema.options.flat(),
      ...LinkLanguageSchema.options.flat(),
    ]);
    return Object.fromEntries(
      Array.from(allLanguages, (lang) => [lang, translateSignal(`language.${lang}`)] as const),
    ) as Record<TextLanguage | LinkLanguage, Signal<string>>;
  }
  private readonly languageTranslations = this.buildLanguageTranslations();
  protected readonly textLanguageOptions = computed(() => {
    return TextLanguageSchema.options.map((x) => ({
      label: this.languageTranslations[x](),
      value: x,
    }));
  });
  protected readonly linkLanguageOptions = computed(() => {
    return LinkLanguageSchema.options.map((x) => ({
      label: this.languageTranslations[x](),
      value: x,
    }));
  });

  protected readonly lookupMapping = new Map<
    z.ZodEnum,
    Signal<{ value: unknown; label: string }[]>
  >([
    [ThemeSchema, this.lookups.themeOptions],
    [AccessRestrictionSchema, this.lookups.accessRestrictionOptions],
    [FrequencySchema, this.lookups.frequencyOptions],
    [PersonalDataSchema, this.lookups.personalDataOptions],
    [LicenseSchema, this.lookups.licenseOptions],
    [AnonymizationPseudonymizationSchema, this.lookups.anonymizationPseudonymizationOptions],
    [ResourceCreationMethodSchema, this.lookups.resourceCreationMethodOptions],
    [LanguageSchema, this.lookups.languageOptions],
    [ResourceTypeGeneralSchema, this.lookups.resourceTypeGeneralOptions],
    [PurposeSchema, this.lookups.purposeOptions],
    [HealthCategorySchema, this.lookups.healthCategoryOptions],
    [DataProcessingStateSchema, this.lookups.dataProcessingStateOptions],
    [ActivityTypeSchema, this.lookups.activityTypeOptions],
    [TextLanguageSchema, this.textLanguageOptions],
    [LinkLanguageSchema, this.linkLanguageOptions],
  ]);

  constructor() {
    super();
    effect(() => {
      const multiple = this.multiple();
      const nullable = this.nullable();
      const value = this.value();
      const schema = this.schema();
      untracked(() => {
        const update = this.coerceValue(multiple, nullable, value, schema);
        if (update !== value) {
          this.value.set(update);
        }
      });
    });
  }

  override focus(options?: FocusOptions): void {
    this.focusControl().nativeElement.focus(options);
  }

  protected getLookup(enumType: z.ZodEnum) {
    const values = this.lookupMapping.has(enumType)
      ? this.lookupMapping.get(enumType)!
      : signal(
          Object.entries(enumType.def.entries).map(([label, value]) => {
            return { label, value };
          }),
        );

    return computed(() => {
      const val = values();
      return this.nullable() && !this.multiple()
        ? [{ value: null, label: this.nullLookupLabel() }, ...val]
        : val;
    });
  }

  protected coerceValue(
    multiple: boolean,
    nullable: boolean,
    currentValue: MaybeNull<MaybeArray<z.infer<T>, TMultiple>, TNullable>,
    schema: T,
  ) {
    const cast = (x: unknown) => x as MaybeNull<MaybeArray<z.infer<T>, TMultiple>, TNullable>;
    if (currentValue === null) {
      if (multiple) {
        return cast(nullable ? null : []);
      }
      return cast(nullable ? null : schema.options[0]);
    }

    if (Array.isArray(currentValue)) {
      if (!multiple) {
        const firstItem = currentValue.at(0);
        return cast(firstItem ? firstItem : nullable ? null : schema.options[0]);
      }
      return cast(nullable && currentValue.length === 0 ? null : currentValue);
    }

    return cast(multiple ? [currentValue] : currentValue);
  }
}
