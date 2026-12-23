# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- FormValueComponent `zod-field-editor` to edit fields only by their zod-schema
- `reference` function to transform string-reference fields into reference fields
  (marked with corresponding referenceType)
- `formModelSchema` method to transform schemas into schemas that don't contain optional
  (undefined) types.
- Base component (`ObjectFormValueControl`) to enable object based editors, including
  two concrete components
  - TextEditor for editing Text
  - LinkEditor for editing Link

### Changes

- new template https://github.com/robert-koch-institut/mex-template/releases/tag/2.5.0
- new template https://github.com/robert-koch-institut/mex-template/releases/tag/2.4.0
- upgrade mex-common to 4.0.0

### Deprecated

### Removed

### Fixed

### Security

## [4.4.0] - 2026-12-18

### Added

- Explanation of project structure and dev hint for location decisions of app parts.
- BaseFormValueControl for optional nullable handling
- StringEditor as nullable FormValueControl to edit string
- NumberEditor as nullable FormValueControl to edit numbers
- Fasttrack for activity including submission
- Component to edit links (LinkEditor)
- Component to handle array edits in forms (ArrayFormValueControl)
- Components to show error messages (FieldErrorSummary and FieldError)
- Component to create Organizations in the dialog (OrganizationCreateDialog)

### Changes

- new template https://github.com/robert-koch-institut/mex-template/releases/tag/2.2.0
- Restructured angular app (`mex\editor\client\src\app`) into shared, core and feature modules.
- FormValueControls now use NullableFormValueControl as base

## [4.3.0] - 2026-11-24

### Added

- Fasttrack for activity (without saving)
- Component to edit links (LinkEditor)
- Component to handle array edits in forms (ArrayFormValueControl)
- Components to show error messages (FieldErrorSummary and FieldError)
- Component to create Organizations in the dialog (OrganizationCreateDialog)

### Removed

- httpd and valkey are dropped from compose to simplify the setup

### Fixed

- use backend connector for proxy endpoint to fix cert verification

## [4.2.0] - 2026-11-12

### Changes

- generate new zod models for mex-model 5.2

### Fixed

- allow unsafe-eval in csp for transloco to work

## [4.1.2] - 2026-11-12

### Added

- recommended category
- error handling for lookups
- code generator to create zod schemas based on pydantic models
- datepicker component to unify usage and handle parse errors
- field-category pipe to determine field-category based on zod schema definition
- rki theme from figma (m3)
- setting `MEX_EDITOR__CORS_ALLOWED_ORIGINS` for browser origins allowed via CORS
- service to submit fasttrack resources
- edit page stub that reads given id from url and loads the corresponding item
- service to raise toasts in order do notify/inform users about successful or errored operations

### Changes

- datepicker now uses string as value input (so use with native mex model values/types)
- selection behaviour of reference-select type filter
- new template https://github.com/robert-koch-institut/mex-template/releases/tag/2.1.0
- models are now defined by zod schemas
- fasttrack-resource form with validation
- fieldsets category is now required and no longer optional
- language-selector now uses toggleButtons instead of a select
- read vocabulary concepts from `mex.model.VOCABULARY_JSON_BY_NAME`, because mex-common
  simplified its vocabularies to plain enums without concepts
- trim served concepts to `identifier`, `prefLabel` and `altLabel`,
  which is all the editor client uses
- bump neo4j to 2026.10 and mex-backend to 4.6
- update mex-common to 3.6
- update python to 3.15

### Removed

- endpoint `GET /vocabulary` listing all vocabulary names, which had no consumer
- disable unused redoc api documentation, swagger ui at `/docs` stays
- removed unused PATCH method from backend api proxy

### Security

- set security headers (CSP, HSTS, nosniff, referrer policy, frame options,
  cache control) on all responses
- restrict CORS origins to explicit setting instead of `*`, defaults to same-origin only
- restrict CORS headers and methods to actually needed entries
- disable critical css inlining in production builds, its `onload` handler would need
  `'unsafe-inline'` scripts

## [4.1.1] - 2026-08-20

### Added

- added github workflow to sync to opencode

### Fixed

- removed leading / in reference-select search result fetching
- align linting workflow with mex-template

## [4.1.0] - 2026-08-18

### Changes

- new template https://github.com/robert-koch-institut/mex-template/releases/tag/1.5.0
- renovate config changes for better angular experience
  - trying renovate dependency dashboard and check usage
- pipes for typeToIconName, toLabel and toLookup
- new control fasttrack reference-select that allows to search
  for existing entities or create them
- ConceptOptions renamed to ConceptLookups and now use the new ToLookupPipe
  (which uses the LabelPipe, moved all lookup and label creation to specific pipes).
- Grouped everything into fasttrack folder to meet the feature approach.
  Some components might be moved to shared
- added sorting linters for imports in typescript files
  and angular component import parameter
- updated dependencies

### Fixed

- manually fixed renovatebot lock file stuff

## [4.0.2] - 2026-08-05

### Fixed

- fix transloco translation path to be relative, not absolute

## [4.0.1] - 2026-08-03

### Fixed

- move polib dependency from dev to main dependencies

## [4.0.0] - 2026-07-30

### Changes

- advance version to keep up with mex-admin and avoid confusions between the two

### Fixed

- fixed base_href typo in settings literal
- fixed documentation pipeline and added missing doc strings

## [0.1.0] - 2026-07-30

### Added

- Initial Layout with header (including theme switcher and language switcher with noop)
  and footer
- Localization with Transloco and script to create model .po to .json files
- vitest/ui for better dev experience
- typedoc to generate typescript documentation
- docs to typescript components
- renovate rule for angular
- fasttrack create resource page
  - including basic fields only
- mex-fieldset component to mimic look of kernUx fieldset
- more linting rules
  - no commented out code
  - no unused imports in component (checked against template)
  - exported members must be documented

### Changes

- BREAKING: renamed from mex-editor-ng to mex-editor
- new template https://github.com/robert-koch-institut/mex-template/releases/tag/1.3.0
- updated angular to 22.0.4
- updated template to https://github.com/robert-koch-institut/mex-template/commit/0d8c47
- a lot of manual package updates to help renovatebot
- updated node to 24.15.0
- updated angular to 21.2.17
- renovate: group non-major npm updates into a single PR

### Fixed

- Tests fail if python tests don't complete successful
- TsDoc generation were not working due to merge failures

## [0.0.4] - 2026-04-28

### Changes

- update button text to test deployment

## [0.0.3] - 2026-04-28

### Fixed

- hardcode base hrefs again but include temporary `editor-ng` path

## [0.0.2] - 2026-04-27

### Fixed

- allow more base hrefs

## [0.0.1] - 2026-04-27

### Added

- setup docker compose and release pipeline
- configure easy debugging with vscode
- integrate backend proxy endpoint and show items in app

### Changes

- pin mex-common >= 1.19
- updated template to https://github.com/robert-koch-institut/mex-template/commit/af9ddc
- updated template to https://github.com/robert-koch-institut/mex-template/commit/172aac
- updated template to https://github.com/robert-koch-institut/mex-template/commit/43f715
