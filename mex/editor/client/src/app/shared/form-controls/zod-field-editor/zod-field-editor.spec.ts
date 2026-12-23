import { TestbedHarnessEnvironment } from "@angular/cdk/testing/testbed";
import type { Type } from "@angular/core";
import { Component, signal, viewChild } from "@angular/core";
import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";
import type { SchemaPath } from "@angular/forms/signals";
import { form, FormField } from "@angular/forms/signals";
import { MatSelectHarness } from "@angular/material/select/testing";
import { By } from "@angular/platform-browser";
import { TranslocoTestingModule } from "@jsverse/transloco";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import z from "zod";

import { LinkFormModelSchema, TextFormModelSchema } from "../../models";
import { NumberEditor } from "../number-editor/number-editor";
import { StringEditor } from "../string-editor/string-editor";
import { validateZodSchema } from "../zod-validate-schema";
import { ZodEnumFieldEditor } from "./zod-enum-field-editor/zod-enum-field-editor";
import { ZodFieldEditor } from "./zod-field-editor";
import { ZodObjectFieldEditor } from "./zod-object-field-editor/zod-object-field-editor";
import { ZodUnionFieldEditor } from "./zod-union-field-editor/zod-union-field-editor";

@Component({
  imports: [FormField, ZodFieldEditor],
  template: `
    <mex-zod-field-editor [formField]="rootForm" [nullable]="allowNullable()" [schema]="schema()" />
  `,
})
class TestHost {
  readonly schema = signal<z.ZodType>(z.string());
  readonly allowNullable = signal(false);
  readonly model = signal<unknown>(null);
  readonly rootForm = form(this.model, (path) => {
    validateZodSchema(
      path as SchemaPath<unknown>,
      () => this.schema(),
      // a nullable control may stay null
      (value) => value === null && this.allowNullable(),
    );
  });
  readonly editor = viewChild.required(ZodFieldEditor);
}

// eslint-disable-next-line @typescript-eslint/naming-convention
const AddressSchema = z.object({
  street: z.string().min(1),
  city: z.string().min(1),
});

// eslint-disable-next-line @typescript-eslint/naming-convention
const PersonSchema = z.object({
  name: z.string().min(1),
  age: z.number().nullable(),
  address: AddressSchema,
});

// eslint-disable-next-line @typescript-eslint/naming-convention
const DeepSchema = z.object({
  level1: z.object({
    level2: z.object({
      level3: z.object({ value: z.string().min(1) }),
      sibling: z.string().nullable(),
    }),
    other: z.string().nullable(),
  }),
});

// eslint-disable-next-line @typescript-eslint/naming-convention
const NullableNestedSchema = z.object({
  title: z.string().min(1),
  address: AddressSchema.nullable(),
});

// eslint-disable-next-line @typescript-eslint/naming-convention
const ContactSchema = z.object({
  name: z.string().min(1),
  role: z.string().nullable(),
});

// eslint-disable-next-line @typescript-eslint/naming-convention
const TreeSchema = z.object({
  title: z.string().min(1),
  tags: z.array(z.string()),
  children: z.array(
    z.object({
      name: z.string().min(1),
      tags: z.array(z.string()),
    }),
  ),
});

// eslint-disable-next-line @typescript-eslint/naming-convention
const KindSchema = z.enum(["alpha", "beta", "gamma"]);

// eslint-disable-next-line @typescript-eslint/naming-convention
const OtherKindSchema = z.enum(["one", "two"]);

/** Signal Forms attaches tracking symbols to objects, JSON drops them. */
const plain = (value: unknown): unknown => JSON.parse(JSON.stringify(value ?? null));

const hasKeys = (value: unknown, keys: string[]): boolean =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  Object.keys(value).sort().join() === keys.join();
const isText = (value: unknown): boolean => hasKeys(value, ["language", "value"]);
const isLink = (value: unknown): boolean => hasKeys(value, ["language", "title", "url"]);
const isArrayOf = (value: unknown, check: (item: unknown) => boolean): boolean =>
  Array.isArray(value) && value.every((item) => check(item));

/**
 * A kind of schema the ZodFieldEditor can render, with a value that fits it and a check whether a
 * value fits it. The check is written by hand and does not use the code under test.
 */
interface Kind {
  name: string;
  schema: z.ZodType;
  sample: () => unknown;
  accepts: (value: unknown) => boolean;
}

/**
 * What is wrong with the model after switching from one kind to another, if anything.
 * A value that fits the new schema stays, any other is replaced by null (nullable) or by a value
 * of the new schema.
 */
function problemOf(from: Kind, to: Kind, model: unknown, nullable: boolean): string | undefined {
  if (to.accepts(from.sample())) {
    return JSON.stringify(plain(model)) === JSON.stringify(plain(from.sample()))
      ? undefined
      : "the value still fits and should have been kept";
  }
  if (nullable) {
    return model === null ? undefined : "should have been replaced by null";
  }
  return to.accepts(model) ? undefined : "should have been replaced by a value of the new schema";
}

const kinds: Kind[] = [
  {
    name: "string",
    schema: z.string(),
    sample: () => "abc",
    accepts: (v) => typeof v === "string",
  },
  { name: "number", schema: z.number(), sample: () => 5, accepts: (v) => typeof v === "number" },
  {
    name: "enum",
    schema: KindSchema,
    sample: () => "beta",
    accepts: (v) => KindSchema.options.includes(v as never),
  },
  {
    name: "other enum",
    schema: OtherKindSchema,
    sample: () => "two",
    accepts: (v) => OtherKindSchema.options.includes(v as never),
  },
  {
    name: "multiple enum",
    schema: z.array(KindSchema),
    sample: () => ["beta"],
    accepts: (v) => isArrayOf(v, (item) => KindSchema.options.includes(item as never)),
  },
  {
    name: "text",
    schema: TextFormModelSchema,
    sample: () => ({ value: "text", language: null }),
    accepts: isText,
  },
  {
    name: "link",
    schema: LinkFormModelSchema,
    sample: () => ({ url: "https://example.org", title: null, language: null }),
    accepts: isLink,
  },
  {
    name: "object",
    schema: ContactSchema,
    sample: () => ({ name: "x", role: null }),
    accepts: (v) => hasKeys(v, ["name", "role"]),
  },
  {
    name: "union",
    schema: z.union([LinkFormModelSchema, TextFormModelSchema]),
    sample: () => ({ value: "text", language: null }),
    accepts: (v) => isText(v) || isLink(v),
  },
  {
    name: "text array",
    schema: z.array(TextFormModelSchema),
    sample: () => [{ value: "text", language: null }],
    accepts: (v) => isArrayOf(v, isText),
  },
  {
    name: "nullable text array",
    schema: z.array(TextFormModelSchema.nullable()),
    sample: () => [{ value: "text", language: null }, null],
    accepts: (v) => isArrayOf(v, (item) => item === null || isText(item)),
  },
  {
    name: "union array",
    schema: z.array(z.union([LinkFormModelSchema, TextFormModelSchema])),
    sample: () => [{ url: "https://example.org", title: null, language: null }],
    accepts: (v) => isArrayOf(v, (item) => isText(item) || isLink(item)),
  },
];

// eslint-disable-next-line max-lines-per-function
describe("ZodFieldEditor", () => {
  let fixture: ComponentFixture<TestHost>;
  let host: TestHost;

  type TextInput = HTMLInputElement | HTMLTextAreaElement;

  const settle = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  /**
   * Mounts the host. Values are applied AFTER the first render, because the object and union
   * editors reset the model to an empty value when they first see their schema.
   */
  const mount = async (
    schema: z.ZodType,
    options: { nullable?: boolean; value?: unknown } = {},
  ): Promise<void> => {
    fixture = TestBed.createComponent(TestHost);
    host = fixture.componentInstance;
    host.schema.set(schema);
    host.allowNullable.set(options.nullable ?? false);
    await settle();
    if (options.value !== undefined) {
      host.model.set(options.value);
      await settle();
    }
  };

  const root = (): HTMLElement => fixture.nativeElement as HTMLElement;

  const count = (selector: string): number => root().querySelectorAll(selector).length;

  /** All text inputs rendered by mex-string-editor, in DOM order (= schema key / item order). */
  const stringInputs = (): TextInput[] =>
    Array.from(
      root().querySelectorAll<TextInput>("mex-string-editor input, mex-string-editor textarea"),
    );

  const stringValues = (): string[] => stringInputs().map((input) => input.value);

  const typeInto = async (input: TextInput | undefined, value: string): Promise<void> => {
    if (input === undefined) {
      throw new Error("input not found");
    }
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
  };

  const nullableOf = (token: Type<{ nullable: () => boolean }>): boolean =>
    fixture.debugElement.query(By.directive(token)).injector.get(token).nullable();

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        TestHost,
        TranslocoTestingModule.forRoot({
          langs: { en: { array: { item: { label: "Item {{ index }}" } } } },
          translocoConfig: { availableLangs: ["en"], defaultLang: "en" },
        }),
      ],
    });
  });

  // -------------------------------------------------------------------------
  describe("schema dispatch", () => {
    const cases: { name: string; schema: z.ZodType; selector: string }[] = [
      { name: "string", schema: z.string(), selector: "mex-string-editor" },
      { name: "number", schema: z.number(), selector: "mex-number-editor" },
      { name: "enum", schema: KindSchema, selector: "mex-zod-enum-field-editor" },
      { name: "object", schema: PersonSchema, selector: "mex-zod-object-field-editor" },
      { name: "array", schema: z.array(z.string()), selector: "mex-array-form-value-control" },
      {
        name: "union",
        schema: z.union([LinkFormModelSchema, TextFormModelSchema]),
        selector: "mex-zod-union-field-editor",
      },
      { name: "link", schema: LinkFormModelSchema, selector: "mex-link-editor" },
      { name: "text", schema: TextFormModelSchema, selector: "mex-text-editor" },
    ];

    it.each(cases)("renders $selector for a $name schema", async ({ schema, selector }) => {
      await mount(schema);
      expect(count(selector)).toBeGreaterThanOrEqual(1);
      expect(root().textContent).not.toContain("UNKNOWN");
    });

    it("renders the unknown fallback for a schema that cannot be resolved", async () => {
      await mount(z.boolean());
      expect(root().textContent).toContain("UNKNOWN");
    });

    it.todo("renders a single-select reference editor (template currently renders a TODO div)");
  });

  // -------------------------------------------------------------------------
  describe("nullable propagation", () => {
    it("passes a nullable schema to the string editor", async () => {
      await mount(z.string().nullable());
      expect(nullableOf(StringEditor)).toBe(true);
    });

    it("passes a nullable control to the string editor even for a non-nullable schema", async () => {
      await mount(z.string(), { nullable: true });
      expect(nullableOf(StringEditor)).toBe(true);
    });

    it("keeps the string editor non-nullable when neither side is nullable", async () => {
      await mount(z.string());
      expect(nullableOf(StringEditor)).toBe(false);
    });

    it("passes nullable to the number editor from both sides", async () => {
      await mount(z.number().nullable());
      expect(nullableOf(NumberEditor)).toBe(true);
      await mount(z.number(), { nullable: true });
      expect(nullableOf(NumberEditor)).toBe(true);
    });

    it("passes nullable to the object editor from both sides", async () => {
      await mount(PersonSchema.nullable());
      expect(nullableOf(ZodObjectFieldEditor)).toBe(true);
      await mount(PersonSchema, { nullable: true });
      expect(nullableOf(ZodObjectFieldEditor)).toBe(true);
    });

    it("passes nullable to the union editor from both sides", async () => {
      const union = z.union([LinkFormModelSchema, TextFormModelSchema]);
      await mount(union.nullable());
      expect(nullableOf(ZodUnionFieldEditor)).toBe(true);
      await mount(union, { nullable: true });
      expect(nullableOf(ZodUnionFieldEditor)).toBe(true);
    });

    it("passes a nullable schema to the enum editor", async () => {
      await mount(KindSchema.nullable());
      expect(nullableOf(ZodEnumFieldEditor)).toBe(true);
    });

    it("passes a nullable control to the enum editor even for a non-nullable schema", async () => {
      await mount(KindSchema, { nullable: true });
      expect(nullableOf(ZodEnumFieldEditor)).toBe(true);
    });

    it("marks array items nullable only when the element schema is nullable", async () => {
      await mount(z.array(z.string().nullable()), { value: [null] });
      expect(nullableOf(StringEditor)).toBe(true);

      await mount(z.array(z.string()), { value: ["a"] });
      expect(nullableOf(StringEditor)).toBe(false);
    });
  });

  // -------------------------------------------------------------------------
  describe("primitives", () => {
    it("shows a model value in the string input", async () => {
      await mount(z.string(), { value: "hello" });
      expect(stringValues()).toEqual(["hello"]);
    });

    it("writes typed text back to the model", async () => {
      await mount(z.string());
      await typeInto(stringInputs()[0], "typed");
      expect(host.model()).toBe("typed");
    });

    it("writes a typed number back to the model as a number", async () => {
      await mount(z.number());
      const input = root().querySelector<HTMLInputElement>("mex-number-editor input");
      await typeInto(input ?? undefined, "42");
      expect(host.model()).toBe(42);
    });

    it("is invalid for an empty required string and valid after typing", async () => {
      await mount(z.string().min(1), { value: "" });
      expect(host.rootForm().valid()).toBe(false);
      await typeInto(stringInputs()[0], "x");
      expect(host.rootForm().valid()).toBe(true);
    });
  });

  // -------------------------------------------------------------------------
  describe("enum", () => {
    it("writes the selected option to the model", async () => {
      await mount(KindSchema);
      const select = await TestbedHarnessEnvironment.loader(fixture).getHarness(MatSelectHarness);
      await select.open();
      const options = await select.getOptions();
      expect(options.length).toBeGreaterThanOrEqual(3);
      await options[1]?.click();
      await settle();
      expect(host.model()).toBe("beta");
    });
  });

  // -------------------------------------------------------------------------
  describe("flat object", () => {
    it("renders one nested editor per key", async () => {
      await mount(ContactSchema);
      expect(count("mex-zod-field-editor")).toBe(1 + 2);
      expect(stringInputs()).toHaveLength(2);
    });

    it("initializes an empty (non-null) object with all keys", async () => {
      await mount(ContactSchema);
      expect(host.model()).not.toBeNull();
      expect(host.model()).toMatchObject({});
      expect(Object.keys(host.model() as object).sort()).toEqual(["name", "role"]);
    });

    it("shows model values in the inputs", async () => {
      await mount(ContactSchema, { value: { name: "Ada", role: "Dev" } });
      expect(stringValues()).toEqual(["Ada", "Dev"]);
    });

    it("keeps already typed values when another field is typed (no overwrite, no reset)", async () => {
      await mount(ContactSchema);
      await typeInto(stringInputs()[0], "Ada");
      await typeInto(stringInputs()[1], "Dev");
      expect(host.model()).toEqual({ name: "Ada", role: "Dev" });
      expect(stringValues()).toEqual(["Ada", "Dev"]);
    });

    it("does not re-create inputs while typing", async () => {
      await mount(ContactSchema);
      const before = stringInputs();
      await typeInto(stringInputs()[0], "Ada");
      await typeInto(stringInputs()[1], "Dev");
      const after = stringInputs();
      expect(after[0]).toBe(before[0]);
      expect(after[1]).toBe(before[1]);
    });

    it("validates required keys", async () => {
      await mount(ContactSchema);
      expect(host.rootForm().valid()).toBe(false);
      await typeInto(stringInputs()[0], "Ada");
      expect(host.rootForm().valid()).toBe(true);
    });

    it("stays null and valid for a nullable root until something is typed", async () => {
      await mount(ContactSchema, { nullable: true });
      expect(host.model()).toBeNull();
      expect(host.rootForm().valid()).toBe(true);
    });
  });

  // -------------------------------------------------------------------------
  describe("nested objects", () => {
    it("renders editors for every level", async () => {
      await mount(PersonSchema);
      expect(stringInputs()).toHaveLength(3);
      expect(count("mex-number-editor")).toBe(1);
      expect(count("mex-zod-object-field-editor")).toBe(2);
    });

    it("writes a nested value to the correct path and leaves siblings alone", async () => {
      await mount(PersonSchema);
      await typeInto(stringInputs()[0], "Ada");
      await typeInto(stringInputs()[1], "Main St");
      await typeInto(stringInputs()[2], "Berlin");
      expect(host.model()).toMatchObject({
        name: "Ada",
        address: { street: "Main St", city: "Berlin" },
      });
    });

    it("typing in a nested field does not change top-level fields", async () => {
      await mount(PersonSchema, {
        value: { name: "Ada", age: 36, address: { street: "", city: "" } },
      });
      await typeInto(stringInputs()[1], "Main St");
      expect(host.model()).toEqual({
        name: "Ada",
        age: 36,
        address: { street: "Main St", city: "" },
      });
    });

    it("shows nested model values", async () => {
      await mount(PersonSchema, {
        value: { name: "Ada", age: 36, address: { street: "Main St", city: "Berlin" } },
      });
      expect(stringValues()).toEqual(["Ada", "Main St", "Berlin"]);
    });

    it("reacts to a replaced nested object in the model", async () => {
      await mount(PersonSchema, {
        value: { name: "Ada", age: 36, address: { street: "Main St", city: "Berlin" } },
      });
      host.model.set({ name: "Bob", age: null, address: { street: "Side St", city: "Bonn" } });
      await settle();
      expect(stringValues()).toEqual(["Bob", "Side St", "Bonn"]);
    });

    it("handles three levels of nesting", async () => {
      await mount(DeepSchema);
      // level3.value, level2.sibling, level1.other (DOM order follows schema key order)
      expect(stringInputs()).toHaveLength(3);
      expect(count("mex-zod-object-field-editor")).toBe(4);

      await typeInto(stringInputs()[0], "deep");
      expect(host.model()).toMatchObject({
        level1: { level2: { level3: { value: "deep" } } },
      });
    });

    it("keeps deep values when deep siblings change", async () => {
      await mount(DeepSchema);
      await typeInto(stringInputs()[0], "deep");
      await typeInto(stringInputs()[1], "sib");
      await typeInto(stringInputs()[2], "oth");
      expect(host.model()).toEqual({
        level1: {
          level2: { level3: { value: "deep" }, sibling: "sib" },
          other: "oth",
        },
      });
    });

    it("propagates an invalid deep value to the root form", async () => {
      await mount(DeepSchema);
      expect(host.rootForm().valid()).toBe(false);
      await typeInto(stringInputs()[0], "deep");
      expect(host.rootForm().valid()).toBe(true);
      await typeInto(stringInputs()[0], "");
      expect(host.rootForm().valid()).toBe(false);
    });

    it("renders a nullable nested object and tolerates null", async () => {
      await mount(NullableNestedSchema, { value: { title: "T", address: null } });
      expect(stringValues()[0]).toBe("T");
      expect(count("mex-zod-object-field-editor")).toBe(2);
      expect(host.rootForm().valid()).toBe(true);
    });

    it("fills a nullable nested object once a nested field is typed", async () => {
      await mount(NullableNestedSchema, { value: { title: "T", address: null } });
      // ASSUMPTION: typing into the placeholder form merges into the value.
      await typeInto(stringInputs()[1], "Main St");
      expect(host.model()).toMatchObject({ title: "T", address: { street: "Main St" } });
    });

    it("shows nested values of a nullable object that is set", async () => {
      await mount(NullableNestedSchema, {
        value: { title: "T", address: { street: "Main St", city: "Berlin" } },
      });
      expect(stringValues()).toEqual(["T", "Main St", "Berlin"]);
    });
  });

  // -------------------------------------------------------------------------
  describe("arrays without objects", () => {
    it("renders no item editors for an empty array", async () => {
      await mount(z.array(z.string()), { value: [] });
      expect(stringInputs()).toHaveLength(0);
    });

    it("renders one editor per item, in order", async () => {
      await mount(z.array(z.string()), { value: ["a", "b", "c"] });
      expect(stringValues()).toEqual(["a", "b", "c"]);
    });

    it("writes a typed value only to its own index", async () => {
      await mount(z.array(z.string()), { value: ["a", "b", "c"] });
      await typeInto(stringInputs()[1], "B");
      expect(host.model()).toEqual(["a", "B", "c"]);
    });

    it("reacts to an item being appended in the model", async () => {
      await mount(z.array(z.string()), { value: ["a"] });
      host.model.set(["a", "b"]);
      await settle();
      expect(stringValues()).toEqual(["a", "b"]);
    });

    it("reacts to the first item being removed in the model", async () => {
      await mount(z.array(z.string()), { value: ["a", "b", "c"] });
      host.model.set(["b", "c"]);
      await settle();
      expect(stringValues()).toEqual(["b", "c"]);
    });

    it("keeps a typed value when items are added afterwards", async () => {
      await mount(z.array(z.string()), { value: ["a"] });
      await typeInto(stringInputs()[0], "A");
      host.model.update((items) => [...(items as string[]), "b"]);
      await settle();
      expect(stringValues()).toEqual(["A", "b"]);
    });

    it("renders no items for a nullable array that is null", async () => {
      await mount(z.array(z.string()).nullable(), { value: null });
      expect(stringInputs()).toHaveLength(0);
      expect(count("mex-array-form-value-control")).toBe(1);
      expect(host.rootForm().valid()).toBe(true);
    });

    it("validates items of an array", async () => {
      await mount(z.array(z.string().min(1)), { value: ["a", ""] });
      expect(host.rootForm().valid()).toBe(false);
      await typeInto(stringInputs()[1], "b");
      expect(host.rootForm().valid()).toBe(true);
    });

    it("renders arrays of arrays", async () => {
      await mount(z.array(z.array(z.string())), { value: [["a", "b"], [], ["c"]] });
      expect(stringValues()).toEqual(["a", "b", "c"]);
      expect(count("mex-array-form-value-control")).toBe(1 + 3);
    });

    it("writes into the right inner array of nested arrays", async () => {
      await mount(z.array(z.array(z.string())), { value: [["a", "b"], ["c"]] });
      await typeInto(stringInputs()[2], "C");
      expect(host.model()).toEqual([["a", "b"], ["C"]]);
    });

    it("renders arrays of numbers", async () => {
      await mount(z.array(z.number()), { value: [1, 2, 3] });
      expect(count("mex-number-editor")).toBe(3);
    });

    it("renders arrays of enums", async () => {
      await mount(z.array(KindSchema), { value: ["alpha", "gamma"] });
      expect(count("mex-zod-enum-field-editor")).toBeGreaterThanOrEqual(1);
    });
  });

  // -------------------------------------------------------------------------
  describe("arrays with objects", () => {
    const contacts = z.array(ContactSchema);

    it("renders the object editors of every item", async () => {
      await mount(contacts, {
        value: [
          { name: "x", role: null },
          { name: "y", role: "r" },
        ],
      });
      expect(count("mex-zod-object-field-editor")).toBe(2);
      expect(stringValues()).toEqual(["x", "", "y", "r"]);
    });

    it("writes a typed value only to its own item", async () => {
      await mount(contacts, {
        value: [
          { name: "x", role: null },
          { name: "y", role: null },
        ],
      });
      await typeInto(stringInputs()[2], "Y");
      expect(host.model()).toMatchObject([
        { name: "x", role: null },
        { name: "Y", role: null },
      ]);
    });

    it("writes into the second field of the first item", async () => {
      await mount(contacts, {
        value: [
          { name: "x", role: null },
          { name: "y", role: null },
        ],
      });
      await typeInto(stringInputs()[1], "lead");
      expect(host.model()).toMatchObject([
        { name: "x", role: "lead" },
        { name: "y", role: null },
      ]);
    });

    it("shifts item values correctly when the first item is removed", async () => {
      await mount(contacts, {
        value: [
          { name: "x", role: "rx" },
          { name: "y", role: "ry" },
        ],
      });
      host.model.set([{ name: "y", role: "ry" }]);
      await settle();
      expect(stringValues()).toEqual(["y", "ry"]);
      expect(count("mex-zod-object-field-editor")).toBe(1);
    });

    it("renders a newly appended item with its own fields", async () => {
      await mount(contacts, { value: [{ name: "x", role: null }] });
      host.model.set([
        { name: "x", role: null },
        { name: "new", role: "r" },
      ]);
      await settle();
      expect(stringValues()).toEqual(["x", "", "new", "r"]);
    });

    it("keeps typed values of existing items when another item is appended", async () => {
      await mount(contacts, { value: [{ name: "x", role: null }] });
      await typeInto(stringInputs()[0], "X");
      host.model.update((items) => [...(items as unknown[]), { name: "n", role: null }]);
      await settle();
      expect(stringValues()).toEqual(["X", "", "n", ""]);
    });

    it("propagates an invalid item to the root form", async () => {
      await mount(contacts, {
        value: [
          { name: "x", role: null },
          { name: "", role: null },
        ],
      });
      expect(host.rootForm().valid()).toBe(false);
      await typeInto(stringInputs()[2], "y");
      expect(host.rootForm().valid()).toBe(true);
    });

    it("renders nothing for an empty array of objects", async () => {
      await mount(contacts, { value: [] });
      expect(count("mex-zod-object-field-editor")).toBe(0);
      expect(host.rootForm().valid()).toBe(true);
    });

    it("handles many items", async () => {
      const items = Array.from({ length: 25 }, (_, i) => ({ name: `n${i}`, role: null }));
      await mount(contacts, { value: items });
      expect(count("mex-zod-object-field-editor")).toBe(25);
      await typeInto(stringInputs()[2 * 24], "last");
      expect(host.model()).toMatchObject([...items.slice(0, 24), { name: "last", role: null }]);
    });

    it("renders arrays of unions of objects", async () => {
      const union = z.union([LinkFormModelSchema, TextFormModelSchema]);
      await mount(z.array(union), { value: [{ url: "https://a.example" }, { value: "text" }] });
      expect(count("mex-zod-union-field-editor")).toBe(2);
    });
  });

  // -------------------------------------------------------------------------
  describe("objects with arrays (deep structures)", () => {
    const fullTree = {
      title: "root",
      tags: ["t1", "t2"],
      children: [
        { name: "c1", tags: ["a"] },
        { name: "c2", tags: [] },
      ],
    };

    it("renders every level of an object / array / object / array structure", async () => {
      await mount(TreeSchema, { value: fullTree });
      // DOM order: title, tags[0], tags[1], children[0].name, children[0].tags[0], children[1].name
      expect(stringValues()).toEqual(["root", "t1", "t2", "c1", "a", "c2"]);
    });

    it("writes into a deeply nested array item without touching anything else", async () => {
      await mount(TreeSchema, { value: fullTree });
      await typeInto(stringInputs()[4], "A");
      expect(host.model()).toMatchObject({
        ...fullTree,
        children: [
          { name: "c1", tags: ["A"] },
          { name: "c2", tags: [] },
        ],
      });
    });

    it("writes into a nested object inside an array of the root object", async () => {
      await mount(TreeSchema, { value: fullTree });
      await typeInto(stringInputs()[5], "C2");
      expect(host.model()).toMatchObject({
        ...fullTree,
        children: [
          { name: "c1", tags: ["a"] },
          { name: "C2", tags: [] },
        ],
      });
    });

    it("writes into the root title without touching arrays", async () => {
      await mount(TreeSchema, { value: fullTree });
      await typeInto(stringInputs()[0], "ROOT");
      expect(host.model()).toEqual({ ...fullTree, title: "ROOT" });
    });

    it("reacts to a grandchild being added in the model", async () => {
      await mount(TreeSchema, { value: fullTree });
      host.model.set({
        ...fullTree,
        children: [
          { name: "c1", tags: ["a", "b"] },
          { name: "c2", tags: ["z"] },
        ],
      });
      await settle();
      expect(stringValues()).toEqual(["root", "t1", "t2", "c1", "a", "b", "c2", "z"]);
    });

    it("is invalid when a deeply nested required field is empty", async () => {
      await mount(TreeSchema, {
        value: { ...fullTree, children: [{ name: "", tags: [] }] },
      });
      expect(host.rootForm().valid()).toBe(false);
      await typeInto(stringInputs()[3], "named");
      expect(host.rootForm().valid()).toBe(true);
    });

    it("starts with an empty valid-shaped model for a non-nullable root", async () => {
      await mount(TreeSchema);
      expect(host.model()).not.toBeNull();
      expect(Object.keys(host.model() as object).sort()).toEqual(["children", "tags", "title"]);
    });
  });

  // -------------------------------------------------------------------------

  // eslint-disable-next-line max-lines-per-function
  describe("stability and schema changes", () => {
    it("keeps the same input elements across unrelated model changes", async () => {
      await mount(PersonSchema, {
        value: { name: "Ada", age: 1, address: { street: "s", city: "c" } },
      });
      const before = stringInputs();
      host.model.update((model) => ({ ...(model as object), age: 2 }));
      await settle();
      const after = stringInputs();
      expect(after).toHaveLength(before.length);
      after.forEach((input, i) => expect(input).toBe(before[i]));
    });

    it("keeps the model when the same schema is re-applied by identity", async () => {
      await mount(ContactSchema, { value: { name: "Ada", role: "Dev" } });
      host.schema.set(ContactSchema);
      await settle();
      expect(host.model()).toEqual({ name: "Ada", role: "Dev" });
    });

    it("replaces the editors when the schema changes", async () => {
      await mount(PersonSchema);
      host.schema.set(z.array(z.string()));
      await settle();
      expect(count("mex-zod-object-field-editor")).toBe(0);
      expect(count("mex-array-form-value-control")).toBe(1);

      host.schema.set(z.string());
      await settle();
      expect(count("mex-array-form-value-control")).toBe(0);
      expect(count("mex-string-editor")).toBe(1);
    });

    it("resets the model to an empty object when the object schema changes", async () => {
      await mount(ContactSchema, { value: { name: "Ada", role: "Dev" } });
      host.schema.set(AddressSchema);
      await settle();
      expect(Object.keys(host.model() as object).sort()).toEqual(["city", "street"]);
    });

    it("toggling nullable on a mounted editor does not throw", async () => {
      await mount(PersonSchema);
      host.allowNullable.set(true);
      await settle();
      host.allowNullable.set(false);
      await settle();
      expect(count("mex-zod-object-field-editor")).toBe(2);
    });

    describe("emits a value that fits the new schema", () => {
      let errors: string[];

      beforeEach(() => {
        errors = [];
        const original = console.error;
        vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
          errors.push(args.map(String).join(" "));
          original(...args);
        });
      });

      afterEach(() => vi.restoreAllMocks());

      // Every kind of schema is switched to every other kind. A value that fits the new schema
      // stays, any other is replaced by null (nullable) or by a value of the new schema.
      it.each([false, true])("when switching between all kinds, nullable: %s", async (nullable) => {
        const failures: string[] = [];

        for (const from of kinds) {
          for (const to of kinds) {
            await mount(from.schema, { nullable, value: from.sample() });
            host.schema.set(to.schema);
            await settle();

            const model = host.model();
            const problem = problemOf(from, to, model, nullable);
            if (problem) {
              failures.push(
                `${from.name} -> ${to.name}: ${problem} (${JSON.stringify(plain(model))})`,
              );
            }
          }
        }

        expect(failures).toEqual([]);
        expect(errors.filter((e) => e.includes("NG0"))).toEqual([]);
      });

      it("ignores refinements: an empty required field does not count as a mismatch", async () => {
        const emptyLinks = [{ url: "", title: null, language: null }];
        await mount(z.array(z.union([LinkFormModelSchema, TextFormModelSchema])), {
          value: emptyLinks,
        });

        // same shape, other schema instance
        host.schema.set(z.array(z.union([TextFormModelSchema, LinkFormModelSchema])));
        await settle();

        expect(plain(host.model())).toEqual(plain(emptyLinks));
      });

      it("takes input after switching from an array to a text", async () => {
        await mount(z.array(TextFormModelSchema), { value: [{ value: "x", language: null }] });
        host.schema.set(TextFormModelSchema);
        await settle();

        await typeInto(root().querySelector<HTMLInputElement>("mex-text-editor input")!, "ab");

        expect(plain(host.model())).toEqual({ value: "ab", language: null });
      });

      it("takes input after switching from a text to an array of nullable texts", async () => {
        await mount(TextFormModelSchema, { value: { value: "x", language: null } });
        host.schema.set(z.array(TextFormModelSchema.nullable()));
        await settle();
        root().querySelector<HTMLButtonElement>(".array-field > button")!.click();
        await settle();

        await typeInto(root().querySelector<HTMLInputElement>("mex-text-editor input")!, "ab");

        expect(plain(host.model())).toEqual([{ value: "ab", language: null }]);
        expect(errors.filter((e) => e.includes("NG0"))).toEqual([]);
      });
    });
  });

  // -------------------------------------------------------------------------
  describe("focus", () => {
    // The template of ZodFieldEditor contains no `#focusControl`, so `activeFocusContol` is
    // always undefined and focus() is a no-op. These tests fail until that is fixed.
    it("focuses the input of a string editor", async () => {
      await mount(z.string());
      host.editor().focus();
      expect(document.activeElement).toBe(stringInputs()[0]);
    });

    it("focuses an input inside an object editor", async () => {
      await mount(ContactSchema);
      host.editor().focus();
      expect(root().contains(document.activeElement)).toBe(true);
      expect(document.activeElement).not.toBe(document.body);
    });

    it("does not throw when nothing focusable is rendered", async () => {
      await mount(z.boolean());
      expect(() => host.editor().focus()).not.toThrow();
    });
  });

  describe("values present when an object editor is created", () => {
    const mountPrepopulated = async (schema: z.ZodType, value: unknown): Promise<void> => {
      fixture = TestBed.createComponent(TestHost);
      host = fixture.componentInstance;
      host.schema.set(schema);
      host.model.set(value);
      await settle();
    };

    it("keeps the data of an array item whose object editor is created later", async () => {
      await mount(z.array(ContactSchema), { value: [] });
      host.model.set([{ name: "x", role: "r" }]);
      await settle();
      expect(host.model()).toMatchObject([{ name: "x", role: "r" }]);
      expect(stringValues()).toEqual(["x", "r"]);
    });

    it("keeps a root object that is populated before the first render", async () => {
      await mountPrepopulated(ContactSchema, { name: "Ada", role: "Dev" });
      expect(host.model()).toEqual({ name: "Ada", role: "Dev" });
      expect(stringValues()).toEqual(["Ada", "Dev"]);
    });

    it("keeps nested object data that is populated before the first render", async () => {
      const value = { name: "Ada", age: 36, address: { street: "Main St", city: "Berlin" } };
      await mountPrepopulated(PersonSchema, value);
      expect(host.model()).toEqual(value);
    });

    it("keeps an array of objects that is populated before the first render", async () => {
      const value = [
        { name: "x", role: null },
        { name: "y", role: "r" },
      ];
      await mountPrepopulated(z.array(ContactSchema), value);
      expect(host.model()).toEqual(value);
    });

    it("still creates an empty object for a null, non-nullable root", async () => {
      await mountPrepopulated(ContactSchema, null);
      expect(host.model()).not.toBeNull();
      expect(Object.keys(host.model() as object).sort()).toEqual(["name", "role"]);
    });

    it("keeps null for a nullable root", async () => {
      fixture = TestBed.createComponent(TestHost);
      host = fixture.componentInstance;
      host.schema.set(ContactSchema);
      host.allowNullable.set(true);
      await settle();
      expect(host.model()).toBeNull();
    });
  });
});
