/* eslint-disable @typescript-eslint/naming-convention */
import z from "zod";

import {
  CreateOrPreviewContactPointSchema,
  CreateOrPreviewOrganizationSchema,
  CreateOrPreviewPersonSchema,
  LinkFormModelSchema,
  TextFormModelSchema,
} from "../shared/models";
import { ActivityTypeSchema, ExtractedActivitySchema } from "../shared/models/generated/activity";
import { PreviewOrganizationalUnitSchema } from "../shared/models/generated/organizational-unit";
import { recommended } from "../shared/models/zod-recommended";

/**
 * Schema for FasttrackActivityModel
 */
export const FastTrackActivityModelSchema = z.object({
  $type: z.literal("FastTrackActivityModel"),
  // required fields
  title: TextFormModelSchema.shape.value,
  abstract: TextFormModelSchema.shape.value,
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
});

/**
 * Model for the Activity fast track creation page.
 */
export type FastTrackActivityModel = z.infer<typeof FastTrackActivityModelSchema>;
