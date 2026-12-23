import { Component, signal } from "@angular/core";
import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";
import type { SchemaPath } from "@angular/forms/signals";
import { form, FormField } from "@angular/forms/signals";
import { By } from "@angular/platform-browser";
import { TranslocoTestingModule } from "@jsverse/transloco";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import z from "zod";

import { LinkFormModelSchema, TextFormModelSchema } from "../../../models";
import { validateZodSchema } from "../../zod-validate-schema";
import { ZodFieldEditor } from "../zod-field-editor";
import { ZodUnionFieldEditor } from "../zod-union-field-editor/zod-union-field-editor";
import { ZodArrayFieldEditor } from "./zod-array-field-editor";

@Component({
  imports: [FormField, ZodFieldEditor],
  selector: "mex-test-host",
  template: `
    <mex-zod-field-editor [formField]="rootForm" [nullable]="allowNullable()" [schema]="schema()" />
  `,
})
class TestHost {
  readonly schema = signal<z.ZodType>(z.array(TextFormModelSchema.nullable()));
  readonly allowNullable = signal(false);
  readonly model = signal<unknown>([]);
  readonly rootForm = form(this.model, (path) => {
    validateZodSchema(
      path as SchemaPath<unknown>,
      () => this.schema(),
      (value) => value === null && this.allowNullable(),
    );
  });
}

@Component({
  imports: [FormField, ZodArrayFieldEditor],
  selector: "mex-standalone-host",
  template: `
    <mex-zod-array-field-editor [formField]="f" [nullable]="nullable()" [schema]="$any(schema())" />
  `,
})
class StandaloneHost {
  readonly schema = signal<z.ZodArray>(z.array(TextFormModelSchema));
  readonly nullable = signal(false);
  readonly model = signal<unknown>([{ value: "x", language: null }]);
  readonly f = form(this.model);
}

/** Signal Forms attaches tracking symbols to object items, JSON drops them. */
const plain = (value: unknown): unknown => JSON.parse(JSON.stringify(value ?? null));

interface ItemCase {
  name: string;
  /** The schema of the items, they are nullable. */
  schema: z.ZodType;
  /** Selector of the input to type in, relative to one row of the array. */
  input: string;
  /** The text typed into the input, as it appears in the model for the given item. */
  read: (item: unknown) => unknown;
  /** Whether an emptied item goes back to `null`. */
  emptiesToNull: boolean;
  /** Prepares an item before typing, e.g. picks the type of a union. */
  prepare?: (fixture: ComponentFixture<TestHost>, row: number) => void;
}

const pickUnionType =
  (schema: z.ZodType) =>
  (fixture: ComponentFixture<TestHost>, row: number): void => {
    const union = fixture.debugElement.queryAll(By.directive(ZodUnionFieldEditor))[row];
    (union.componentInstance as ZodUnionFieldEditor<z.ZodUnion>).changeSchema(schema);
  };

const itemCases: ItemCase[] = [
  {
    name: "text",
    schema: TextFormModelSchema.nullable(),
    input: "mex-text-editor input",
    read: (item) => (item as { value: string } | null)?.value,
    emptiesToNull: true,
  },
  {
    name: "link",
    schema: LinkFormModelSchema.nullable(),
    input: "mex-link-editor input",
    read: (item) => (item as { url: string } | null)?.url,
    emptiesToNull: true,
  },
  {
    name: "generic object",
    schema: z.object({ a: z.string(), b: z.string() }).nullable(),
    input: "mex-zod-object-field-editor input",
    read: (item) => (item as { a: string } | null)?.a,
    emptiesToNull: true,
  },
  {
    name: "union",
    schema: z.union([LinkFormModelSchema, TextFormModelSchema]).nullable(),
    input: "mex-text-editor input",
    read: (item) => (item as { value: string } | null)?.value,
    emptiesToNull: false,
    prepare: pickUnionType(TextFormModelSchema),
  },
];

// eslint-disable-next-line max-lines-per-function
describe("ZodArrayFieldEditor", () => {
  let fixture: ComponentFixture<TestHost>;
  let host: TestHost;
  let errors: string[];

  const settle = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const root = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const model = (): unknown[] => plain(host.model()) as unknown[];
  const rows = (): HTMLElement[] => [...root().querySelectorAll<HTMLElement>("li.row")];
  const input = (selector: string, row: number) =>
    rows()[row].querySelector<HTMLInputElement>(selector)!;
  const itemField = (row: number) =>
    (host.rootForm as unknown as Record<number, () => { touched(): boolean }>)[row]();
  const noOrphanErrors = () => expect(errors.filter((e) => e.includes("NG0"))).toEqual([]);

  const addItem = async (): Promise<void> => {
    root().querySelector<HTMLButtonElement>(".array-field > button")!.click();
    await settle();
  };
  const removeItem = async (row: number): Promise<void> => {
    rows()[row].querySelector<HTMLButtonElement>(".actions button:last-of-type")!.click();
    await settle();
  };
  const typeInto = async (selector: string, row: number, text: string): Promise<void> => {
    const element = input(selector, row);
    element.value = text;
    element.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
  };

  beforeEach(async () => {
    errors = [];
    const original = console.error;
    vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
      errors.push(args.map(String).join(" "));
      original(...args);
    });
    await TestBed.configureTestingModule({
      imports: [
        TestHost,
        StandaloneHost,
        TranslocoTestingModule.forRoot({
          langs: { en: { array: { item: { label: "Item {{ index }}" } } } },
          translocoConfig: { availableLangs: ["en"], defaultLang: "en" },
        }),
      ],
    }).compileComponents();
  });

  afterEach(() => vi.restoreAllMocks());

  // Items that are `null` or primitives are identified by their index in Signal Forms, objects by
  // a tracking symbol. An item that changes between `null` and an object, or that is replaced by
  // another object, gets a new field. The editor that is still bound to the old field used to fail
  // with "NG01902: Orphan field, looking for property '0' of <root>" (or NG01904).
  describe("nullable items that are objects", () => {
    beforeEach(async () => {
      fixture = TestBed.createComponent(TestHost);
      host = fixture.componentInstance;
      await settle();
    });

    const open = async (c: ItemCase): Promise<void> => {
      host.schema.set(z.array(c.schema));
      await settle();
    };
    /** Adds an item and picks its type, if there is one. */
    const addPreparedItem = async (c: ItemCase, row: number): Promise<void> => {
      await addItem();
      c.prepare?.(fixture, row);
      await settle();
    };
    /** Types the text character by character and returns the typed value in the model per step. */
    const typeSlowly = async (c: ItemCase, row: number, text: string): Promise<unknown[]> => {
      const seen: unknown[] = [];
      for (let i = 1; i <= text.length; i++) {
        await typeInto(c.input, row, text.slice(0, i));
        seen.push(c.read(model()[row]));
      }
      return seen;
    };

    describe.each(itemCases)("$name | null", (c) => {
      it("keeps every typed character, including the first, and returns to null when emptied", async () => {
        await open(c);
        await addItem();
        expect(model()).toEqual([null]);
        c.prepare?.(fixture, 0);
        await settle();

        expect(await typeSlowly(c, 0, "abc")).toEqual(["a", "ab", "abc"]);

        await typeInto(c.input, 0, "");
        if (c.emptiesToNull) {
          expect(model()).toEqual([null]);
        }
        expect(await typeSlowly(c, 0, "xy")).toEqual(["x", "xy"]);
        noOrphanErrors();
      });

      it("handles several items independently, also after one is removed", async () => {
        await open(c);
        await addPreparedItem(c, 0);
        await addPreparedItem(c, 1);

        await typeSlowly(c, 1, "b");
        await typeSlowly(c, 0, "a");
        expect(model().map((item) => c.read(item))).toEqual(["a", "b"]);

        await removeItem(0);
        expect(model().map((item) => c.read(item))).toEqual(["b"]);
        expect(await typeSlowly(c, 0, "bc")).toEqual(["b", "bc"]);
        noOrphanErrors();
      });

      it("keeps the focus and the touched state while typing", async () => {
        await open(c);
        await addPreparedItem(c, 0);

        input(c.input, 0).focus();
        await typeInto(c.input, 0, "a");
        expect(document.activeElement).toBe(input(c.input, 0));

        input(c.input, 0).dispatchEvent(new Event("blur"));
        await settle();
        expect(itemField(0).touched()).toBe(true);

        // from here on it is an object that stays an object, it must stay the same field
        await typeInto(c.input, 0, "ab");
        expect(itemField(0).touched()).toBe(true);
        noOrphanErrors();
      });
    });

    it("replaces an object by another object when the type of a union item changes", async () => {
      const union = itemCases.find((c) => c.name === "union")!;
      await open(union);
      await addItem();

      pickUnionType(LinkFormModelSchema)(fixture, 0);
      await settle();
      await typeInto("mex-link-editor input", 0, "abc");
      expect((model()[0] as { url: string }).url).toBe("abc");

      pickUnionType(TextFormModelSchema)(fixture, 0);
      await settle();
      expect(await typeSlowly(union, 0, "xy")).toEqual(["x", "xy"]);

      pickUnionType(LinkFormModelSchema)(fixture, 0);
      await settle();
      await typeInto("mex-link-editor input", 0, "q");
      expect((model()[0] as { url: string }).url).toBe("q");
      noOrphanErrors();
    });

    it("changes a null item of a nested array into an array", async () => {
      host.schema.set(z.array(z.array(z.string()).nullable()));
      await settle();
      await addItem();
      expect(model()).toEqual([null]);

      rows()[0].querySelector<HTMLButtonElement>(".array-field > button")!.click();
      await settle();
      const seen: unknown[] = [];
      for (const text of ["a", "ab", "abc"]) {
        await typeInto("mex-string-editor input", 0, text);
        seen.push((model()[0] as string[])[0]);
      }
      expect(seen).toEqual(["a", "ab", "abc"]);
      noOrphanErrors();
    });
  });

  describe("schema change", () => {
    let standalone: ComponentFixture<StandaloneHost>;
    let hostOfStandalone: StandaloneHost;

    beforeEach(async () => {
      standalone = TestBed.createComponent(StandaloneHost);
      hostOfStandalone = standalone.componentInstance;
      await standalone.whenStable();
    });

    const change = async (schema: z.ZodArray): Promise<void> => {
      hostOfStandalone.schema.set(schema);
      standalone.detectChanges();
      await standalone.whenStable();
    };

    it("drops items of the previous schema", async () => {
      await change(z.array(z.string()));
      expect(hostOfStandalone.model()).toEqual([]);
    });

    it("emits null instead if the control is nullable", async () => {
      hostOfStandalone.nullable.set(true);
      await change(z.array(z.string()));
      expect(hostOfStandalone.model()).toBeNull();
    });

    it("keeps items that still fit the new schema", async () => {
      await change(z.array(TextFormModelSchema.nullable()));
      expect(plain(hostOfStandalone.model())).toEqual([{ value: "x", language: null }]);
    });
  });
});
