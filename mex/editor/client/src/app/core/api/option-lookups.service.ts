import { httpResource } from "@angular/common/http";
import type { Signal } from "@angular/core";
import { computed, inject, Injectable } from "@angular/core";
import { translateSignal, TranslocoService } from "@jsverse/transloco";

import type { Concept } from "../../shared/models/concept";
import type { LinkLanguage, TextLanguage } from "../../shared/models/generated/shared";
import { LinkLanguageSchema, TextLanguageSchema } from "../../shared/models/generated/shared";
import type { PaginatedItemsContainer } from "../../shared/models/paginated-items-container";
import { ToLookupPipe } from "../../shared/pipes/to-lookup-pipe";
import { ToastNotifier } from "../notifications/toasts/toast-notifier";

@Injectable({ providedIn: "root" })
/**
 * Provides concepts as options.
 */
export class OptionLookups {
  private readonly transloco = inject(TranslocoService);
  private readonly lookupPipe = new ToLookupPipe();
  private readonly notifier = inject(ToastNotifier);
  private readonly languageTranslations = this.buildLanguageTranslations();

  readonly accessRestrictionOptions = this.buildConceptOptions("access-restriction");
  readonly activityTypeOptions = this.buildConceptOptions("activity-type");
  readonly anonymizationPseudonymizationOptions = this.buildConceptOptions(
    "anonymization-pseudonymization",
  );
  readonly dataProcessingStateOptions = this.buildConceptOptions("data-processing-state");
  readonly frequencyOptions = this.buildConceptOptions("frequency");
  readonly healthCategoryOptions = this.buildConceptOptions("health-category");
  readonly languageOptions = this.buildConceptOptions("language");
  readonly licenseOptions = this.buildConceptOptions("license");
  readonly personalDataOptions = this.buildConceptOptions("personal-data");
  readonly purposeOptions = this.buildConceptOptions("purpose");
  readonly themeOptions = this.buildConceptOptions("theme");
  readonly resourceCreationMethodOptions = this.buildConceptOptions("resource-creation-method");
  readonly resourceTypeGeneralOptions = this.buildConceptOptions("resource-type-general");
  readonly textLanguageOptions = this.buildLanguageOptions(TextLanguageSchema.options);
  readonly linkLanguageOptions = this.buildLanguageOptions(LinkLanguageSchema.options);

  private buildLanguageTranslations(): Record<TextLanguage | LinkLanguage, Signal<string>> {
    const allLanguages = new Set<TextLanguage | LinkLanguage>([
      ...TextLanguageSchema.options.flat(),
      ...LinkLanguageSchema.options.flat(),
    ]);
    return Object.fromEntries(
      Array.from(allLanguages, (lang) => [lang, translateSignal(`language.${lang}`)] as const),
    ) as Record<TextLanguage | LinkLanguage, Signal<string>>;
  }

  private buildLanguageOptions(language: (TextLanguage | LinkLanguage)[]) {
    return computed(() =>
      language.map((value) => ({ value, label: this.languageTranslations[value]() })),
    );
  }

  private sortedValues(vocabulary: PaginatedItemsContainer<Concept>) {
    const currentLang = this.transloco.activeLang();
    const lookups = vocabulary.items.map((x) => this.lookupPipe.transform(x, currentLang));
    return lookups.sort((a, b) => a.label.localeCompare(b.label));
  }

  private buildConceptOptions(name: string) {
    const vocabReq = httpResource<PaginatedItemsContainer<Concept>>(
      () => `api/v0/vocabulary/${name}`,
      { defaultValue: { items: [], total: 0 } },
    );

    return computed(() => {
      const error = vocabReq.error();
      if (error) {
        this.notifier.error(
          {
            msgKey: "errors.services.concept-lookup.loading.message",
            params: { lookupName: name },
          },
          { msgKey: "errors.services.concept-lookup.loading.title" },
          error,
        );
        const snap = vocabReq.snapshot();
        return snap.status == "resolved" ? this.sortedValues(snap.value) : [];
      }

      const vocab = vocabReq.value();
      return this.sortedValues(vocab);
    });
  }
}
