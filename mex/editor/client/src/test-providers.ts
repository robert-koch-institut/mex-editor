import { provideHttpClient, withXhr } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { signal } from "@angular/core";
import { provideRouter } from "@angular/router";
import { TranslocoTestingModule } from "@jsverse/transloco";

import { ConceptLookups } from "./app/core/api/concept-lookups.service";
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
    provide: ConceptLookups,
    useValue: {
      accessRestrictionOptions: signal([
        { id: "accessRestriction-1", label: "1. AccessRestriction" },
        { id: "accessRestriction-2", label: "2. AccessRestriction" },
      ]),
      activityTypeOptions: signal([
        { id: "activityType-1", label: "1. ActivityType" },
        { id: "activityType-2", label: "2. ActivityType" },
      ]),
      anonymizationPseudonymizationOptions: signal([
        { id: "anonymizationPseudonymization-1", label: "1. AnonymizationPseudonymization" },
        { id: "anonymizationPseudonymization-2", label: "2. AnonymizationPseudonymization" },
      ]),
      dataProcessingStateOptions: signal([
        { id: "dataProcessingState-1", label: "1. DataProcessingState" },
        { id: "dataProcessingState-2", label: "2. DataProcessingState" },
      ]),
      frequencyOptions: signal([
        { id: "frequency-1", label: "1. Frequency" },
        { id: "frequency-2", label: "2. Frequency" },
      ]),
      healthCategoryOptions: signal([
        { id: "healthCategory-1", label: "1. HealthCategory" },
        { id: "healthCategory-2", label: "2. HealthCategory" },
      ]),
      languageOptions: signal([
        { id: "language-1", label: "1. Language" },
        { id: "language-2", label: "2. Language" },
      ]),
      licenseOptions: signal([
        { id: "license-1", label: "1. License" },
        { id: "license-2", label: "2. License" },
      ]),
      personalDataOptions: signal([
        { id: "personalData-1", label: "1. PersonalData" },
        { id: "personalData-2", label: "2. PersonalData" },
      ]),
      purposeOptions: signal([
        { id: "purpose-1", label: "1. Purpose" },
        { id: "purpose-2", label: "2. Purpose" },
      ]),
      themeOptions: signal([
        { id: "theme-1", label: "1. Theme" },
        { id: "theme-2", label: "2. Theme" },
      ]),
      resourceCreationMethodOptions: signal([
        { id: "resourceCreationMethod-1", label: "1. ResourceCreationMethod" },
        { id: "resourceCreationMethod-2", label: "2. ResourceCreationMethod" },
      ]),
      resourceTypeGeneralOptions: signal([
        { id: "resourceTypeGeneral-1", label: "1. ResourceTypeGeneral" },
        { id: "resourceTypeGeneral-2", label: "2. ResourceTypeGeneral" },
      ]),
    },
  },
];

export default testProviders;
