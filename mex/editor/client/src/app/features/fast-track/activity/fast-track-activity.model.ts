/* eslint-disable @typescript-eslint/naming-convention */
import z from "zod";

import {
  CreateOrPreviewContactPointSchema,
  CreateOrPreviewOrganizationSchema,
  CreateOrPreviewPersonSchema,
  LinkFormModelSchema,
} from "../../../shared/models";
import {
  ActivityTypeSchema,
  ExtractedActivitySchema,
} from "../../../shared/models/generated/activity";
import { PreviewOrganizationalUnitSchema } from "../../../shared/models/generated/organizational-unit";
import { TextSchema } from "../../../shared/models/generated/shared";
import { formModelSchema } from "../../../shared/models/zod-form-model";
import { recommended } from "../../../shared/models/zod-meta";

/**
 * Schema for FasttrackActivityModel
 */
export const FastTrackActivityModelSchema = formModelSchema(
  z
    .object({
      // required fields
      title: TextSchema.shape.value,
      abstract: TextSchema.shape.value,
      contact: z
        .union([
          CreateOrPreviewPersonSchema,
          CreateOrPreviewContactPointSchema,
          PreviewOrganizationalUnitSchema,
        ])
        .array()
        .nonempty(),
      responsibleUnit: z.array(PreviewOrganizationalUnitSchema).nonempty(),
      activityType: z.array(ActivityTypeSchema),

      // recommended fields
      shortName: recommended(z.string()),
      involvedPerson: recommended(z.array(CreateOrPreviewPersonSchema)),
      involvedUnit: recommended(z.array(PreviewOrganizationalUnitSchema)),
      start: recommended(ExtractedActivitySchema.shape.start.unwrap().element.nullable()),
      end: recommended(ExtractedActivitySchema.shape.end.unwrap().element.nullable()),
      funderOrCommissioner: recommended(CreateOrPreviewOrganizationSchema.array()),
      website: recommended(z.array(LinkFormModelSchema)),

      // optional fields
    })
    .meta({ title: "Activity" }),
);

/**
 * Model for the Activity fast track creation page.
 */
export type FastTrackActivityModel = z.infer<typeof FastTrackActivityModelSchema>;
