import { isDevMode } from "@angular/core";
import type { Routes } from "@angular/router";

import { Edit } from "./features/edit/edit";
import { FastTrackActivity } from "./features/fast-track/activity/fast-track-activity";
import { FastTrackResource } from "./features/fast-track/resource/fast-track-resource";
import { StartPage } from "./features/start-page/start-page";

/**
 * All routes for the app.
 */
const appRoutes: Routes = [
  { path: "", component: StartPage },

  { path: "create/activity", component: FastTrackActivity },
  { path: "create/resource", component: FastTrackResource },

  { path: "edit/:entityId", component: Edit },
];

/**
 * Dev routes (only available in dev mode) for the app.
 */
const devRoutes: Routes = [
  {
    path: "dev/figma-test",
    loadComponent: () =>
      import("./features/dev/figma-test-page/figma-test-page").then((m) => m.FigmaTestPage),
  },
  {
    path: "dev/zodeditor-test",
    loadComponent: () =>
      import("./features/dev/zod-field-editor-test-page/zod-field-editor-test-page").then(
        (m) => m.ZodFieldEditorTestPage,
      ),
  },
];

/**
 * All registered Routes for the app.
 */
export const routes: Routes = [
  ...appRoutes,
  ...(isDevMode() ? devRoutes : []), // Optional: Redirect any unknown URLs back to the root
  ...[{ path: "**", redirectTo: "" }],
];
