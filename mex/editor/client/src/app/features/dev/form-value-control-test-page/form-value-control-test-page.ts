import { JsonPipe } from "@angular/common";
import { Component, signal } from "@angular/core";
import type { SchemaPath } from "@angular/forms/signals";
import { form, FormField, validateStandardSchema } from "@angular/forms/signals";
import { MatFormField, MatLabel } from "@angular/material/form-field";
import { MatOption, MatSelect } from "@angular/material/select";
import { MatSlideToggle } from "@angular/material/slide-toggle";
import z from "zod";

import { Datepicker } from "../../../shared/form-controls/datepicker/datepicker";
import { LinkEditor } from "../../../shared/form-controls/link-editor/link-editor";
import { NumberEditor } from "../../../shared/form-controls/number-editor/number-editor";
import { StringEditor } from "../../../shared/form-controls/string-editor/string-editor";
import { TextEditor } from "../../../shared/form-controls/text-editor/text-editor";
import { ZodArrayFieldEditor } from "../../../shared/form-controls/zod-field-editor/zod-array-field-editor/zod-array-field-editor";
import { ZodEnumFieldEditor } from "../../../shared/form-controls/zod-field-editor/zod-enum-field-editor/zod-enum-field-editor";
import { ZodFieldEditor } from "../../../shared/form-controls/zod-field-editor/zod-field-editor";
import { ZodObjectFieldEditor } from "../../../shared/form-controls/zod-field-editor/zod-object-field-editor/zod-object-field-editor";
import { validateZodSchema } from "../../../shared/form-controls/zod-validate-schema";
import type { LinkFormModel, TextFormModel } from "../../../shared/models";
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
import { formModelSchema } from "../../../shared/models/zod-form-model";
import { recommended } from "../../../shared/models/zod-meta";
import { reference } from "../../../shared/models/zod-reference";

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
      linkOrText: z.union([LinkFormModelSchema, TextFormModelSchema]),
      linkOrTextNullable: z.union([LinkFormModelSchema, TextFormModelSchema]).nullable(),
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
// eslint-disable-next-line @typescript-eslint/naming-convention
const ArrayUnionSchema = z.array(z.union([LinkFormModelSchema, TextFormModelSchema]));
// eslint-disable-next-line @typescript-eslint/naming-convention
const ArrayNullableUnionSchema = z.array(
  z.union([LinkFormModelSchema, TextFormModelSchema]).nullable(),
);

@Component({
  imports: [
    Datepicker,
    FormField,
    JsonPipe,
    LinkEditor,
    MatFormField,
    MatLabel,
    MatOption,
    MatSelect,
    MatSlideToggle,
    NumberEditor,
    StringEditor,
    TextEditor,
    ZodArrayFieldEditor,
    ZodEnumFieldEditor,
    ZodFieldEditor,
    ZodObjectFieldEditor,
  ],
  selector: "mex-form-value-control-test-page",
  styleUrl: "./form-value-control-test-page.scss",
  templateUrl: "./form-value-control-test-page.html",
})
/**
 * Testpage for some form value controls.
 */
export class FormValueControlTestPage {
  stringModel = signal<string>(null as unknown as string);
  allowNullableString = signal(false);
  stringForm = form(this.stringModel);

  numberModel = signal<number>(Number.NaN as unknown as number);
  allowNullableNumber = signal(false);
  numberForm = form(this.numberModel);

  dateModel = signal<string>(null as unknown as string);
  allowNullableDate = signal(false);
  dateForm = form(this.dateModel);

  linkModel = signal<LinkFormModel>(null as unknown as LinkFormModel);
  allowNullableLink = signal(false);
  linkForm = form(this.linkModel, (path) => validateStandardSchema(path, LinkFormModelSchema));

  textModel = signal<TextFormModel>(null as unknown as TextFormModel);
  allowNullableText = signal(false);
  textForm = form(this.textModel, (path) => validateStandardSchema(path, TextFormModelSchema));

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

  arrayOptions = [
    { value: z.array(z.string()), label: "String Array" },
    { value: z.array(TextFormModelSchema), label: "Text Array" },
    { value: z.array(TextFormModelSchema.nullable()), label: "Text | null Array" },
  ];
  arraySchema = signal(this.arrayOptions[0].value as z.ZodArray);
  arrayModel = signal(null);
  allowNullableArray = signal(false);
  arrayForm = form(this.arrayModel, (path) => {
    validateZodSchema(
      path as SchemaPath<unknown>,
      () => this.arraySchema(),
      // a nullable control may stay null
      (value) => value === null && this.allowNullableArray(),
    );
  });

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

  anySchemaOptions = [
    { value: ArrayUnionSchema, label: "ArrayUnionSchema" },
    { value: ArrayNullableUnionSchema, label: "ArrayNullableUnionSchema" },
    { value: LinkFormModelSchema, label: "LinkFormModelSchema" },
    { value: FastTrackActivityTestModelSchema, label: "FastTrackActivityTestModelSchema" },
    { value: TextFormModelSchema, label: "TextFormModelSchema" },
    {
      value: z.array(
        z.array(
          z.union([
            z.string().meta({ title: "Simple String" }),
            LinkFormModelSchema,
            z
              .object({
                string: z.string(),
                union: z.union([TextFormModelSchema, LinkFormModelSchema, z.number()]),
              })
              .meta({ title: "inner object" }),
          ]),
        ),
      ),
      label: "WildSchema",
    },
  ];
  anySchemaSchema = signal(this.anySchemaOptions[0].value as z.ZodType);
  anySchemaModel = signal(null);
  allowNullableAnySchemaObject = signal(false);
  anySchemaObjectForm = form(this.anySchemaModel, (path) => {
    validateZodSchema(
      path as SchemaPath<unknown>,
      () => this.anySchemaSchema(),
      // a nullable control may stay null
      (value) => value === null && this.allowNullableAnySchemaObject(),
    );
  });
}
