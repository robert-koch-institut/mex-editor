import { JsonPipe } from "@angular/common";
import { Component, signal } from "@angular/core";
import { form, FormField } from "@angular/forms/signals";
import { MatFormField, MatLabel, MatOption, MatSelect } from "@angular/material/select";
import { MatSlideToggle } from "@angular/material/slide-toggle";
import type z from "zod";

import { LinkEditor } from "../../../shared/form-controls/link-editor/link-editor";
import { ZodEnumFieldEditor } from "../../../shared/form-controls/zod-field-editor/zod-enum-field-editor/zod-enum-field-editor";
import { ZodObjectFieldEditor } from "../../../shared/form-controls/zod-field-editor/zod-object-field-editor/zod-object-field-editor";
import type { LinkFormModel } from "../../../shared/models";
import { LinkFormModelSchema, TextFormModelSchema } from "../../../shared/models";
import { ActivityTypeSchema } from "../../../shared/models/generated/activity";
import {
  FrequencySchema,
  HealthCategorySchema,
  ResourceTypeGeneralSchema,
} from "../../../shared/models/generated/resource";
import { FastTrackActivityModelSchema } from "../../fast-track/activity/fast-track-activity.model";
import { FastTrackResourceModelSchema } from "../../fast-track/resource/fast-track-resource.model";

@Component({
  imports: [
    FormField,
    JsonPipe,
    LinkEditor,
    MatFormField,
    MatLabel,
    MatOption,
    MatSelect,
    MatSlideToggle,
    ZodEnumFieldEditor,
    ZodObjectFieldEditor,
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

  linkModel = signal<LinkFormModel | null>(null);
  allowNullableLink = signal(false);
  linkForm = form(this.linkModel);

  objectOptions = [
    { value: LinkFormModelSchema, label: "LinkFormModelSchema" },
    { value: FastTrackActivityModelSchema, label: "FastTrackActivityModelSchema" },
    { value: TextFormModelSchema, label: "TextFormModelSchema" },
    { value: FastTrackResourceModelSchema, label: "FastTrackResourceModelSchema" },
  ];
  objectSchema = signal(this.objectOptions[0].value as z.ZodObject);
  objectModel = signal(null);
  allowNullableObject = signal(false);
  objectForm = form(this.objectModel);
}
