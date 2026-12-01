import type { StepperSelectionEvent } from "@angular/cdk/stepper";
import type { AfterViewInit, Signal } from "@angular/core";
import { Component, computed, inject, input, signal } from "@angular/core";
import type { Field, ValidationError } from "@angular/forms/signals";
import {
  form,
  FormField,
  FormRoot,
  StandardSchemaValidationError,
  validateStandardSchema,
} from "@angular/forms/signals";
import { MatButton } from "@angular/material/button";
import { MatStepperModule } from "@angular/material/stepper";
import { ActivatedRoute, Router } from "@angular/router";
import { TranslocoDirective, TranslocoService } from "@jsverse/transloco";

import { FieldCategoryPipe } from "../../shared/field-category-pipe";
import { FieldError } from "../../shared/field-error/field-error";
import { addFieldLabelKeysAndDescriptionKeys } from "../../shared/field-metadata.pipe";
import { Fieldset } from "../../shared/fieldset/fieldset";
import { ValidationErrorMessagePipe } from "../../shared/validation-error-message-pipe";
import { ZodFieldEditor } from "../../shared/zod-field-editor/zod-field-editor";
import { createEmptyValue } from "../../shared/zod-util";
import { groupConf } from "../field-group-config";
import type { CreateResourceFormModel } from "./create-resource.model";
import { CreateResourceFormModelSchema } from "./create-resource.model";

/**
 * FieldGroupEntry API documentation.
 */
export interface FieldGroupEntry<TFormModel> {
  key: keyof TFormModel;
  field: Field<TFormModel[keyof TFormModel]>;
  schema: (typeof CreateResourceFormModelSchema.shape)[keyof typeof CreateResourceFormModelSchema.shape];
}

/**
 * FieldGroup API documentation.
 */
export interface FieldGroup {
  groupName: string;
  fields: FieldGroupEntry<CreateResourceFormModel>[];
  errors: Signal<ValidationError.WithFieldTree[]>;
}

@Component({
  imports: [
    FieldCategoryPipe,
    FieldError,
    Fieldset,
    FormField,
    FormRoot,
    MatButton,
    MatStepperModule,
    TranslocoDirective,
    ValidationErrorMessagePipe,
    ZodFieldEditor,
  ],
  selector: "mex-create-resource",
  styleUrl: "./create-resource.scss",
  templateUrl: "./create-resource.html",
})

/**
 * Component to create a Resource with all fields.
 */
export class CreateResource implements AfterViewInit {
  ngAfterViewInit(): void {
    console.log(this.emptyModel);
  }
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  emptyModel = createEmptyValue(CreateResourceFormModelSchema, this.transloco.activeLang);

  model = signal<CreateResourceFormModel>({ ...this.emptyModel, keyword: [] });

  resourceForm = form(
    this.model,
    (schema) => {
      validateStandardSchema(schema, CreateResourceFormModelSchema);
      addFieldLabelKeysAndDescriptionKeys(schema, CreateResourceFormModelSchema, "Resource");
    },
    {
      submission: {
        action: async (_field) => {
          // eslint-disable-next-line no-console
          console.log("submit", this.model());
        },
        onInvalid: (field) => {
          const firstError = field().errorSummary()[0];
          firstError?.fieldTree().focusBoundControl();
        },
        ignoreValidators: "all",
      },
    },
  );

  readonly step = input<string>();
  readonly availableSteps = computed(() => {
    return [...this.groups().map((g) => g.groupName), "summary"];
  });

  readonly selectedIndex = computed(() => {
    const step = this.step();
    const index = this.availableSteps().findIndex((s) => s === step);
    return index === -1 ? 0 : index;
  });

  onStepChanged(event: StepperSelectionEvent, info: { isLastStep: boolean }) {
    if (info.isLastStep) {
      this.resourceForm().markAsTouched();
    }
    const stepName = this.availableSteps().at(event.selectedIndex);
    if (stepName) {
      this.router.navigate(["..", stepName], {
        relativeTo: this.route,
      });
    }
  }

  focusControl(error: ValidationError.WithFieldTree) {
    const tree = error.fieldTree();
    setTimeout(() => tree.focusBoundControl(), 250);
  }

  protected readonly groups = computed<FieldGroup[]>(() => {
    const grouped = new Map<string, FieldGroupEntry<CreateResourceFormModel>[]>();

    // Get strictly typed keys from your model
    const keys = Object.keys(
      CreateResourceFormModelSchema.shape,
    ) as (keyof CreateResourceFormModel)[];

    for (const key of keys) {
      const groupName =
        groupConf.resource.categories.find((x) => x.properties.includes(key))?.id ?? "other";

      const field = this.resourceForm[key];
      const entries = grouped.get(groupName) ?? [];
      entries.push({ key, field, schema: CreateResourceFormModelSchema.shape[key] });
      grouped.set(groupName, entries);
    }

    return Array.from(grouped, ([groupName, fields]) => createFieldGroups(groupName, fields)).sort(
      (a, b) => a.position - b.position,
    );
  });
}

function createFieldGroups(groupName: string, fields: FieldGroupEntry<CreateResourceFormModel>[]) {
  const errors = computed(() => {
    return fields
      .map((x) => {
        const state = x.field();
        return state.touched()
          ? state.errorSummary().map((error) => ({
              error,
              depth:
                error instanceof StandardSchemaValidationError
                  ? (error.issue.path?.length ?? 1)
                  : 1,
            }))
          : [];
      })
      .flat()
      .sort((a, b) => a.depth - b.depth)
      .map((x) => x.error);
  });
  return {
    groupName,
    fields,
    errors,
    position: groupConf.resource.categories.findIndex((c) => c.id === groupName),
  };
}
