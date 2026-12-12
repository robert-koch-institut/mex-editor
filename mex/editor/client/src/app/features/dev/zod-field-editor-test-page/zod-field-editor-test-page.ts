import { JsonPipe } from "@angular/common";
import { Component, signal } from "@angular/core";
import type { SchemaPath } from "@angular/forms/signals";
import { form, FormField, validateStandardSchema } from "@angular/forms/signals";
import { MatFormField, MatLabel, MatOption, MatSelect } from "@angular/material/select";
import { MatSlideToggle } from "@angular/material/slide-toggle";
import z from "zod";

import { LinkEditor } from "../../../shared/form-controls/link-editor/link-editor";
import { ZodEnumFieldEditor } from "../../../shared/form-controls/zod-field-editor/zod-enum-field-editor/zod-enum-field-editor";
import { ZodObjectFieldEditor } from "../../../shared/form-controls/zod-field-editor/zod-object-field-editor/zod-object-field-editor";
import type { LinkFormModel } from "../../../shared/models";
import { LinkFormModelSchema, TextFormModelSchema } from "../../../shared/models";
import {
  ActivityTypeSchema,
  BaseActivitySchema,
  ExtractedActivitySchema,
} from "../../../shared/models/generated/activity";
import {
  FrequencySchema,
  HealthCategorySchema,
  ResourceTypeGeneralSchema,
} from "../../../shared/models/generated/resource";
import { TextSchema } from "../../../shared/models/generated/shared";
import { validateZodSchema } from "../../../shared/models/validate-zod-schema";
import { formModelSchema } from "../../../shared/models/zod-form-model";
import { recommended, reference } from "../../../shared/models/zod-meta";

// eslint-disable-next-line @typescript-eslint/naming-convention
const FastTrackActivityTestModelSchema = formModelSchema(
  z
    .object({
      // required fields
      title: TextSchema.shape.value,
      abstract: TextSchema.shape.value,
      contact: reference(BaseActivitySchema.shape.contact, [
        "Person",
        "ContactPoint",
        "OrganizationalUnit",
      ]),
      responsibleUnit: reference(BaseActivitySchema.shape.responsibleUnit, ["OrganizationalUnit"]),
      activityType: z.array(ActivityTypeSchema),

      // recommended fields
      shortName: recommended(z.string()),
      involvedPerson: recommended(reference(BaseActivitySchema.shape.involvedPerson, ["Person"])),
      involvedUnit: recommended(
        reference(BaseActivitySchema.shape.involvedUnit, ["OrganizationalUnit"]),
      ),
      start: recommended(ExtractedActivitySchema.shape.start.unwrap().element.nullable()),
      end: recommended(ExtractedActivitySchema.shape.end.unwrap().element.nullable()),
      funderOrCommissioner: recommended(
        reference(BaseActivitySchema.shape.funderOrCommissioner, ["Organization"]),
      ),
      website: recommended(z.array(LinkFormModelSchema)),

      // optional fields
    })
    .meta({ title: "Activity" }),
);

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

  linkModel = signal<LinkFormModel>(null as unknown as LinkFormModel);
  allowNullableLink = signal(false);
  linkForm = form(this.linkModel, (path) => validateStandardSchema(path, LinkFormModelSchema));

  objectOptions = [
    { value: LinkFormModelSchema, label: "LinkFormModelSchema" },
    { value: FastTrackActivityTestModelSchema, label: "FastTrackActivityTestModelSchema" },
    { value: TextFormModelSchema, label: "TextFormModelSchema" },
  ];
  objectSchema = signal(this.objectOptions[0].value as z.ZodObject);
  objectModel = signal(null);
  allowNullableObject = signal(false);
  objectForm = form(this.objectModel, (path) => {
    validateZodSchema(
      path as SchemaPath<unknown>,
      () => this.objectSchema(),
      // a nullable control may stay null
      (value) => value === null && this.allowNullableObject(),
    );
  });
}
