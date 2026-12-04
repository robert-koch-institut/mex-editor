import { Component, inject, signal } from "@angular/core";
import {
  disabled,
  form,
  FormField,
  FormRoot,
  validateStandardSchema,
} from "@angular/forms/signals";
import { MatAutocompleteModule } from "@angular/material/autocomplete";
import { MatButton } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import { MatOption } from "@angular/material/core";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatFormFieldModule, MatPrefix } from "@angular/material/form-field";
import { MatIcon } from "@angular/material/icon";
import { MatInput } from "@angular/material/input";
import { MatProgressSpinner } from "@angular/material/progress-spinner";
import { MatSelect } from "@angular/material/select";
import { MatSlideToggle } from "@angular/material/slide-toggle";
import { Router } from "@angular/router";
import { TranslocoDirective, TranslocoPipe, TranslocoService } from "@jsverse/transloco";

import { ConceptLookups } from "../../../core/api/concept-lookups.service";
import { FastTrackSubmission } from "../../../core/api/fast-track-submission";
import { ToastNotifier } from "../../../core/notifications/toasts/toast-notifier";
import { Fieldset } from "../../../shared/fieldset/fieldset";
import { Datepicker } from "../../../shared/form-controls/datepicker/datepicker";
import { ReferenceSelect } from "../../../shared/form-controls/reference-select/reference-select";
import type { Frequency } from "../../../shared/models/generated/resource";
import { SubmissionError } from "../../../shared/models/submission-result";
import { FieldCategoryPipe } from "../../../shared/pipes/field-category-pipe";
import type { FastTrackResourceModel } from "./fast-track-resource.model";
import { FastTrackResourceModelSchema } from "./fast-track-resource.model";

@Component({
  selector: "mex-fast-track-resource",
  imports: [
    Datepicker,
    FieldCategoryPipe,
    Fieldset,
    FormField,
    FormRoot,
    MatAutocompleteModule,
    MatButton,
    MatChipsModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIcon,
    MatInput,
    MatOption,
    MatPrefix,
    MatProgressSpinner,
    MatSelect,
    MatSlideToggle,
    ReferenceSelect,
    TranslocoDirective,
    TranslocoPipe,
  ],
  templateUrl: "./fast-track-resource.html",
  styleUrl: "./fast-track-resource.scss",
})
/**
 * Page to create a resource the fast way.
 */
export class FastTrackResource {
  private readonly router = inject(Router);
  private readonly notifier = inject(ToastNotifier);
  private readonly translocoService = inject(TranslocoService);
  private readonly submission = inject(FastTrackSubmission);
  protected readonly resourceSchema = FastTrackResourceModelSchema;
  protected readonly conceptOptions = inject(ConceptLookups);

  isPrefillChecked = signal(false);
  model = signal<FastTrackResourceModel>({
    title: "",
    description: "",
    theme: [],
    spatial: "",
    resourceCreationMethod: [],
    accrualPeriodicity: null as unknown as Frequency,
    start: null,
    end: null,
    hasLegalBasis: "",
    provenance: "",
    rights: "",
    keywords: {
      de: [],
      en: [],
    },
    unitInCharge: [],
    contact: [],
    creator: [],
    contributingUnit: [],
    contributor: [],
  });

  resourceForm = form(
    this.model,
    (schema) => {
      validateStandardSchema(schema, FastTrackResourceModelSchema);
      disabled(schema.rights, { when: this.isPrefillChecked });
    },
    {
      submission: {
        action: async (field) => {
          const validModel = field().value();
          const submitResult = await this.submission.submitResource(validModel);
          if (submitResult.success) {
            this.router.navigate(["edit", submitResult.response.stableTargetId]);
            this.notifier.success(
              { msgKey: "fasttrack.resource.toast.success.message" },
              { msgKey: "fasttrack.resource.toast.success.title" },
            );
          } else if (submitResult.error instanceof SubmissionError) {
            this.notifier.submissionError(
              { msgKey: "fasttrack.resource.toast.submissionError.message" },
              { msgKey: "fasttrack.resource.toast.submissionError.title" },
              submitResult.error as SubmissionError<{ $type: string }>,
            );
          } else {
            this.notifier.error(
              { msgKey: "fasttrack.resource.toast.error.message" },
              { msgKey: "fasttrack.resource.toast.error.title" },
              submitResult.error,
            );
          }
        },
        onInvalid: (field) => {
          const firstError = field().errorSummary()[0];
          firstError?.fieldTree().focusBoundControl();
        },
      },
    },
  );

  prefillRights(fill: boolean) {
    this.model.update((x) => {
      const text = fill
        ? this.translocoService.translate("fasttrack.resource.fields.rights.prefill.text")
        : "";
      return { ...x, rights: text };
    });
  }

  addKeyword(lang: keyof FastTrackResourceModel["keywords"], keyword: string) {
    keyword = keyword.trim();
    if (keyword) {
      this.model.update((x) => {
        const unique = new Set([...x.keywords[lang], keyword]);
        return {
          ...x,
          keywords: {
            ...x.keywords,
            [lang]: [...unique.values()],
          },
        };
      });
    }
  }

  removeKeyword(lang: keyof FastTrackResourceModel["keywords"], keyword: string) {
    this.model.update((x) => {
      const unique = new Set(x.keywords[lang]);
      unique.delete(keyword);
      return {
        ...x,
        keywords: { ...x.keywords, [lang]: [...unique.values()] },
      };
    });
  }
}
