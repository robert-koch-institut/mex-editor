import { provideHttpClient, withXhr } from "@angular/common/http";
import type { ApplicationConfig } from "@angular/core";
import { provideBrowserGlobalErrorListeners } from "@angular/core";
import { provideRouter, withComponentInputBinding } from "@angular/router";

import { routes } from "./app.routes";
import { iconAppInitializer } from "./core/config/icons.provider";
import { materialDefaultOptionProviders } from "./core/config/material-defaults.provider";
import { zodInitProvider } from "./core/config/zod.provider";
import { translocoProviders } from "./core/i18n/transloco";

/**
 * Config for application.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withXhr()),
    provideRouter(routes, withComponentInputBinding()),
    translocoProviders,
    materialDefaultOptionProviders,
    zodInitProvider,
    iconAppInitializer,
  ],
};
