import { Component, inject, signal } from "@angular/core";
import { form, FormField, FormRoot, validateStandardSchema } from "@angular/forms/signals";
import { MatAutocompleteModule } from "@angular/material/autocomplete";
import { MatButton } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIcon } from "@angular/material/icon";
import { MatInput } from "@angular/material/input";
import { MatProgressSpinner } from "@angular/material/progress-spinner";
import { MatOption, MatPrefix, MatSelect } from "@angular/material/select";
import { TranslocoDirective, TranslocoPipe, TranslocoService } from "@jsverse/transloco";

import { ConceptLookups } from "../../../core/api/concept-lookups.service";
import { Fieldset } from "../../../shared/fieldset/fieldset";
import {
  ArrayFormValueControl,
  ArrayItemTemplate,
} from "../../../shared/form-controls/array-form-value-control/array-form-value-control";
import { Datepicker } from "../../../shared/form-controls/datepicker/datepicker";
import { LinkEditor } from "../../../shared/form-controls/link-editor/link-editor";
import { ReferenceSelect } from "../../../shared/form-controls/reference-select/reference-select";
import { asLinkLanguage } from "../../../shared/models";
import type { Link } from "../../../shared/models/generated/shared";
import { FieldCategoryPipe } from "../../../shared/pipes/field-category-pipe";
import type { FastTrackActivityModel } from "./fast-track-activity.model";
import { FastTrackActivityModelSchema } from "./fast-track-activity.model";

@Component({
  selector: "mex-fast-track-activity",
  imports: [
    ArrayFormValueControl,
    ArrayItemTemplate,
    Datepicker,
    FieldCategoryPipe,
    Fieldset,
    FormField,
    FormRoot,
    LinkEditor,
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
    ReferenceSelect,
    TranslocoDirective,
    TranslocoPipe,
  ],

  templateUrl: "./fast-track-activity.html",
  styleUrl: "./fast-track-activity.scss",
})
/**
 * Page to create an activity in a fast way.
 */
export class FastTrackActivity {
  protected readonly transloco = inject(TranslocoService);
  protected readonly conceptOptions = inject(ConceptLookups);
  protected readonly activitySchema = FastTrackActivityModelSchema;

  model = signal<FastTrackActivityModel>({
    title: "",
    shortName: "",
    abstract: "",
    contact: [],
    activityType: [],
    funderOrCommissioner: [],
    involvedPerson: [],
    involvedUnit: [],
    responsibleUnit: [],
    website: [],
    end: null,
    start: null,
  });

  activityForm = form(
    this.model,
    (schema) => {
      validateStandardSchema(schema, FastTrackActivityModelSchema);
    },
    {
      submission: {
        action: async (field) => {
          const validModel = field().value();
          // eslint-disable-next-line no-console
          console.log("SUBMITTED", validModel);
        },
        onInvalid: (field) => {
          const firstError = field().errorSummary()[0];
          firstError?.fieldTree().focusBoundControl();
        },
      },
    },
  );

  createNewLink = () =>
    ({ url: "", language: asLinkLanguage(this.transloco.getActiveLang()) }) as Link;
}
