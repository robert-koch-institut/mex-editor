import { JsonPipe } from "@angular/common";
import { Component, signal } from "@angular/core";
import { form, FormField } from "@angular/forms/signals";
import { MatFormField, MatLabel, MatOption, MatSelect } from "@angular/material/select";
import { MatSlideToggle } from "@angular/material/slide-toggle";
import type z from "zod";

import { ZodEnumFieldEditor } from "../../../shared/form-controls/zod-field-editor/zod-enum-field-editor/zod-enum-field-editor";
import { ActivityTypeSchema } from "../../../shared/models/generated/activity";
import {
  FrequencySchema,
  HealthCategorySchema,
  ResourceTypeGeneralSchema,
} from "../../../shared/models/generated/resource";

@Component({
  imports: [
    FormField,
    JsonPipe,
    MatFormField,
    MatLabel,
    MatOption,
    MatSelect,
    MatSlideToggle,
    ZodEnumFieldEditor,
  ],
  selector: "mex-zod-field-editor-test-page",
  styleUrl: "./zod-field-editor-test-page.scss",
  templateUrl: "./zod-field-editor-test-page.html",
})
/**
 * ZodFieldEditor devTest
 */
export class ZodFieldEditorTestPage {
  enumOptions: { value: z.ZodEnum; label: string }[] = [
    { value: HealthCategorySchema, label: "HealthCategorySchema" },
    { value: ResourceTypeGeneralSchema, label: "ResourceTypeGeneralSchema" },
    { value: ActivityTypeSchema, label: "ActivityTypeSchema" },
    { value: FrequencySchema, label: "FrequencySchema" },
  ];
  enumSchema = signal(this.enumOptions[0].value);
  enumModel = signal(null);
  allowMultipleEnum = signal(false);
  allowNullableEnum = signal(false);
  enumForm = form(this.enumModel);
}
