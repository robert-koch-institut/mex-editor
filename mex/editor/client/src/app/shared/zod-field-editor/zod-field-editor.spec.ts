import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { form } from "@angular/forms/signals";
import { By } from "@angular/platform-browser";
import { TranslocoService, TranslocoTestingModule } from "@jsverse/transloco";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { ConceptLookups } from "../concept-lookups.service";
import { asLinkLanguage, asTextLanguage } from "../models";
import { LinkSchema, TextSchema, ThemeSchema } from "../models/generated/shared";
import { innerOf } from "../models/zod-util";
import type {
  ResolvedArraySchema,
  ResolvedEnumArraySchema,
  ResolvedEnumSchema,
  ResolvedObjectSchema,
} from "./zod-field-editor";
import { ZodFieldEditor } from "./zod-field-editor";

/** Minimal stand-in for ConceptLookups: every option signal that ZodFieldEditor maps. */
function createLookupsMock() {
  const options = (name: string) => signal([{ value: name, label: name, data: name }]);
  return {
    themeOptions: options("theme"),
    accessRestrictionOptions: options("accessRestriction"),
    frequencyOptions: options("frequency"),
    personalDataOptions: options("personalData"),
    licenseOptions: options("license"),
    anonymizationPseudonymizationOptions: options("anonymizationPseudonymization"),
    resourceCreationMethodOptions: options("resourceCreationMethod"),
    languageOptions: options("language"),
    resourceTypeGeneralOptions: options("resourceTypeGeneral"),
    purposeOptions: options("purpose"),
    healthCategoryOptions: options("healthCategory"),
    dataProcessingStateOptions: options("dataProcessingState"),
    activityTypeOptions: options("activityType"),
    textLanguageOptions: options("textLanguage"),
    linkLanguageOptions: options("linkLanguage"),
  };
}

@Component({
  imports: [ZodFieldEditor],
  template: `<mex-zod-field-editor [formField]="field" [schema]="schema()" />`,
})
class Host {
  readonly schema = signal<z.ZodType>(z.string());
  readonly model = signal<unknown>("");
  readonly field = form(this.model);
}

interface Internals {
  createEmptyValue(schema: z.ZodType): unknown;
}

// eslint-disable-next-line max-lines-per-function
describe("ZodFieldEditor", () => {
  const lookups = createLookupsMock();

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { en: {} },
          translocoConfig: { availableLangs: ["en"], defaultLang: "en" },
        }),
      ],
      providers: [{ provide: ConceptLookups, useValue: lookups }],
    });
    // Only the component logic is under test; the template pulls in many child components.
    TestBed.overrideComponent(ZodFieldEditor, { set: { template: "", imports: [] } });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function create(schema: z.ZodType, value: unknown = "") {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.model.set(value);
    fixture.componentInstance.schema.set(schema);
    fixture.detectChanges();
    const editor = fixture.debugElement.query(By.directive(ZodFieldEditor))
      .componentInstance as ZodFieldEditor<z.ZodType>;
    return { fixture, editor, internals: editor as unknown as Internals };
  }

  describe("helpers", () => {
    it("innerOf returns the wrapped schema", () => {
      const inner = z.string();
      expect(innerOf(inner.optional())).toBe(inner);
      expect(innerOf(inner.nullable())).toBe(inner);
    });
  });

  // eslint-disable-next-line max-lines-per-function
  describe("resolvedSchema", () => {
    it("resolves strings", () => {
      const { editor } = create(z.string());
      expect(editor.resolvedSchema()).toMatchObject({
        $type: "string",
        zodType: "string",
        optional: false,
        nullable: false,
      });
    });

    it("resolves numbers", () => {
      const { editor } = create(z.number(), 1);
      expect(editor.resolvedSchema().$type).toBe("number");
    });

    it("flags optional and nullable wrappers and unwraps them", () => {
      const inner = z.string();
      const { editor } = create(inner.nullable().optional(), "x");
      const resolved = editor.resolvedSchema();
      expect(resolved).toMatchObject({ $type: "string", optional: true, nullable: true });
      expect(resolved.unwrappedSchema).toBe(inner);
    });

    it("keeps the original (wrapped) schema as `schema`", () => {
      const schema = z.string().optional();
      const { editor } = create(schema, "x");
      expect(editor.resolvedSchema().schema).toBe(schema);
    });

    it("resolves the shared LinkSchema as link and TextSchema as text", () => {
      expect(create(LinkSchema, { url: "" }).editor.resolvedSchema().$type).toBe("link");
      expect(create(TextSchema, { value: "" }).editor.resolvedSchema().$type).toBe("text");
    });

    it("resolves other objects as object and exposes the object schema", () => {
      const schema = z.object({ a: z.string() });
      const resolved = create(schema, { a: "" }).editor.resolvedSchema() as ResolvedObjectSchema;
      expect(resolved.$type).toBe("object");
      expect(resolved.objectSchema).toBe(schema);
    });

    it("resolves arrays of non-enums as array with an element schema", () => {
      const element = z.string();
      const resolved = create(z.array(element), []).editor.resolvedSchema() as ResolvedArraySchema;
      expect(resolved.$type).toBe("array");
      expect(resolved.elementSchema).toBe(element);
    });

    it("createNewItem of an array creates an empty element", () => {
      const resolved = create(
        z.array(z.string()),
        [],
      ).editor.resolvedSchema() as ResolvedArraySchema;
      expect(resolved.createNewItem()).toBe("");
    });

    it("resolves enums with the options of the matching lookup", () => {
      const resolved = create(ThemeSchema, undefined).editor.resolvedSchema() as ResolvedEnumSchema;
      expect(resolved.$type).toBe("enum");
      expect(resolved.options()).toBe(lookups.themeOptions());
    });

    it("prepends a null option for nullable enums", () => {
      const { editor } = create(ThemeSchema.nullable(), null);
      const options = (editor.resolvedSchema() as ResolvedEnumSchema).options();
      expect(options[0]).toEqual({
        value: null,
        label: editor.selectNoneLabel(),
        data: null,
      });
      expect(options.slice(1)).toEqual(lookups.themeOptions());
    });

    it("prepends an undefined option for optional (non-nullable) enums", () => {
      const { editor } = create(ThemeSchema.optional(), undefined);
      const options = (editor.resolvedSchema() as ResolvedEnumSchema).options();
      expect(options[0]).toMatchObject({ value: undefined, data: undefined });
      expect(options.slice(1)).toEqual(lookups.themeOptions());
    });

    it("uses the null option when the enum is both nullable and optional", () => {
      const { editor } = create(ThemeSchema.nullable().optional(), null);
      const options = (editor.resolvedSchema() as ResolvedEnumSchema).options();
      expect(options[0]?.value).toBeNull();
    });

    it("resolves arrays of enums as enum-array", () => {
      const resolved = create(
        z.array(ThemeSchema),
        [],
      ).editor.resolvedSchema() as ResolvedEnumArraySchema;
      expect(resolved.$type).toBe("enum-array");
      expect(resolved.options()).toBe(lookups.themeOptions());
    });

    it("respects optional/nullable of the array element for enum-array options", () => {
      const { editor } = create(z.array(ThemeSchema.nullable()), []);
      const options = (editor.resolvedSchema() as ResolvedEnumArraySchema).options();
      expect(options[0]?.value).toBeNull();
    });

    it("returns an empty option list (and logs) for enums without a lookup", () => {
      const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
      const resolved = create(
        z.enum(["a", "b"]),
        "a",
      ).editor.resolvedSchema() as ResolvedEnumSchema;
      expect(resolved.options()).toEqual([]);
      expect(log).toHaveBeenCalled();
    });

    it("resolves unsupported types as unknown without a formField", () => {
      const resolved = create(z.boolean(), false).editor.resolvedSchema();
      expect(resolved.$type).toBe("unknown");
      expect("formField" in resolved).toBe(false);
    });
  });

  describe("createEmptyValue", () => {
    let internals: Internals;
    let activeLang: string;

    beforeEach(() => {
      ({ internals } = create(z.string()));
      activeLang = TestBed.inject(TranslocoService).getActiveLang();
    });

    it("returns undefined for optional and null for nullable/null", () => {
      expect(internals.createEmptyValue(z.string().optional())).toBeUndefined();
      expect(internals.createEmptyValue(z.string().nullable())).toBeNull();
      expect(internals.createEmptyValue(z.null())).toBeNull();
    });

    it("returns the default value for default/prefault", () => {
      expect(internals.createEmptyValue(z.string().default("x"))).toBe("x");
      expect(internals.createEmptyValue(z.string().prefault("y"))).toBe("y");
    });

    it("unwraps readonly and nonoptional", () => {
      expect(internals.createEmptyValue(z.string().readonly())).toBe("");
      expect(internals.createEmptyValue(z.string().nonoptional())).toBe("");
    });

    it("creates primitives", () => {
      expect(internals.createEmptyValue(z.string())).toBe("");
      expect(internals.createEmptyValue(z.number())).toBeNaN();
      expect(internals.createEmptyValue(z.boolean())).toBe(false);
    });

    it("uses the first option of enums, literals and unions", () => {
      expect(internals.createEmptyValue(z.enum(["a", "b"]))).toBe("a");
      expect(internals.createEmptyValue(z.literal("x"))).toBe("x");
      expect(internals.createEmptyValue(z.union([z.string(), z.number()]))).toBe("");
    });

    it("creates an empty array", () => {
      expect(internals.createEmptyValue(z.array(z.string()))).toEqual([]);
    });

    it("creates objects recursively", () => {
      const schema = z.object({
        a: z.string(),
        b: z.number(),
        c: z.string().nullable(),
        d: z.object({ e: z.array(z.string()) }),
      });
      expect(internals.createEmptyValue(schema)).toEqual({
        a: "",
        b: NaN,
        c: null,
        d: { e: [] },
      });
    });

    it("creates an empty link with the active language", () => {
      expect(internals.createEmptyValue(LinkSchema)).toEqual({
        url: "",
        language: asLinkLanguage(activeLang),
      });
    });

    it("creates an empty text with the active language", () => {
      expect(internals.createEmptyValue(TextSchema)).toEqual({
        value: "",
        language: asTextLanguage(activeLang),
      });
    });

    it("returns undefined for unsupported types", () => {
      expect(internals.createEmptyValue(z.date())).toBeUndefined();
    });
  });
});
