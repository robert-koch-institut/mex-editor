import { provideHttpClient, withXhr } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { signal } from "@angular/core";
import { provideRouter } from "@angular/router";
import { TranslocoTestingModule } from "@jsverse/transloco";

import { OptionLookups } from "./app/core/api/option-lookups.service";
import { iconAppInitializer } from "./app/core/config/icons.provider";
import { materialDefaultOptionProviders } from "./app/core/config/material-defaults.provider";
import { translocoConfig, translocoProviders } from "./app/core/i18n/transloco";

/* eslint-disable @typescript-eslint/naming-convention */
const de = {
  "test.headline": "Titelzeile",
  "test.icuMessageFormat": "{count, plural, one {EINER} other {VIELE}}",
  "test.fieldset.label": "deutsches label",
};

const en = {
  "test.headline": "Headline",
  "test.icuMessageFormat": "{count, plural, one {ONE} other {MANY}}",
  "test.fieldset.label": "english label",
};
/* eslint-enable @typescript-eslint/naming-convention */

const [_, ...translocoTestProviders] = translocoProviders;

const testProviders = [
  provideRouter([]),
  provideHttpClient(withXhr()),
  provideHttpClientTesting(),
  TranslocoTestingModule.forRoot({
    langs: { de, en },
    translocoConfig,
    preloadLangs: true,
  }).providers,
  translocoTestProviders,
  materialDefaultOptionProviders,
  iconAppInitializer,
  {
    provide: OptionLookups,
    useValue: {
      accessRestrictionOptions: signal([
        { value: "accessRestriction-1", label: "1. AccessRestriction" },
        { value: "accessRestriction-2", label: "2. AccessRestriction" },
      ]),
      activityTypeOptions: signal([
        { value: "activityType-1", label: "1. ActivityType" },
        { value: "activityType-2", label: "2. ActivityType" },
      ]),
      anonymizationPseudonymizationOptions: signal([
        { value: "anonymizationPseudonymization-1", label: "1. AnonymizationPseudonymization" },
        { value: "anonymizationPseudonymization-2", label: "2. AnonymizationPseudonymization" },
      ]),
      dataProcessingStateOptions: signal([
        { value: "dataProcessingState-1", label: "1. DataProcessingState" },
        { value: "dataProcessingState-2", label: "2. DataProcessingState" },
      ]),
      frequencyOptions: signal([
        { value: "frequency-1", label: "1. Frequency" },
        { value: "frequency-2", label: "2. Frequency" },
      ]),
      healthCategoryOptions: signal([
        { value: "healthCategory-1", label: "1. HealthCategory" },
        { value: "healthCategory-2", label: "2. HealthCategory" },
      ]),
      languageOptions: signal([
        { value: "language-1", label: "1. Language" },
        { value: "language-2", label: "2. Language" },
      ]),
      licenseOptions: signal([
        { value: "license-1", label: "1. License" },
        { value: "license-2", label: "2. License" },
      ]),
      personalDataOptions: signal([
        { value: "personalData-1", label: "1. PersonalData" },
        { value: "personalData-2", label: "2. PersonalData" },
      ]),
      purposeOptions: signal([
        { value: "purpose-1", label: "1. Purpose" },
        { value: "purpose-2", label: "2. Purpose" },
      ]),
      themeOptions: signal([
        { value: "theme-1", label: "1. Theme" },
        { value: "theme-2", label: "2. Theme" },
      ]),
      resourceCreationMethodOptions: signal([
        { value: "resourceCreationMethod-1", label: "1. ResourceCreationMethod" },
        { value: "resourceCreationMethod-2", label: "2. ResourceCreationMethod" },
      ]),
      resourceTypeGeneralOptions: signal([
        { value: "resourceTypeGeneral-1", label: "1. ResourceTypeGeneral" },
        { value: "resourceTypeGeneral-2", label: "2. ResourceTypeGeneral" },
      ]),
      textLanguageOptions: signal([
        { value: "de", label: "1. TextLanguage" },
        { value: "en", label: "2. TextLanguage" },
      ]),
      linkLanguageOptions: signal([
        { value: "de", label: "1. LinkLanguage" },
        { value: "en", label: "2. LinkLanguage" },
      ]),
    },
  },
];

export default testProviders;
