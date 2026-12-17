import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import z from "zod";

import { checkIfValueMatchesObjectShape } from "../../../shared/form-controls/zod-field-editor/helper";
import { ZodUnionFieldEditor } from "../../../shared/form-controls/zod-field-editor/zod-union-field-editor/zod-union-field-editor";
import { LinkFormModelSchema, TextFormModelSchema } from "../../../shared/models";
import { FormValueControlTestPage } from "./form-value-control-test-page";

const plain = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

// eslint-disable-next-line max-lines-per-function
describe("FormValueControlTestPage: a schema change emits a value matching the new schema", () => {
  let page: FormValueControlTestPage;
  let fixture: ComponentFixture<FormValueControlTestPage>;
  let errors: string[];

  const settle = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    errors = [];
    const original = console.error;
    console.error = (...args: unknown[]) => {
      errors.push(args.map(String).join(" "));
      original(...args);
    };
    await TestBed.configureTestingModule({
      imports: [FormValueControlTestPage],
    }).compileComponents();
    fixture = TestBed.createComponent(FormValueControlTestPage);
    page = fixture.componentInstance;
    await settle();
  });

  describe("array", () => {
    it("drops items of the old schema", async () => {
      page.arraySchema.set(page.arrayOptions[1].value as never); // Text Array
      await settle();
      page.arrayModel.set([{ value: "x", language: null }] as never);
      await settle();

      page.arraySchema.set(page.arrayOptions[0].value as never); // String Array
      await settle();

      expect(plain(page.arrayModel())).toEqual([]);
      expect(page.arrayForm().valid()).toBe(true);
    });

    it("emits null for a nullable array", async () => {
      page.allowNullableArray.set(true);
      page.arraySchema.set(page.arrayOptions[1].value as never);
      await settle();
      page.arrayModel.set([{ value: "x", language: null }] as never);
      await settle();

      page.arraySchema.set(page.arrayOptions[0].value as never);
      await settle();

      expect(page.arrayModel()).toBeNull();
    });

    it("keeps items that still match the new schema", async () => {
      page.arraySchema.set(page.arrayOptions[1].value as never); // Text Array
      await settle();
      page.arrayModel.set([{ value: "x", language: null }] as never);
      await settle();

      page.arraySchema.set(page.arrayOptions[2].value as never); // Text | null Array
      await settle();

      expect(plain(page.arrayModel())).toEqual([{ value: "x", language: null }]);
    });
  });

  describe("enum", () => {
    const options = (index: number) => page.enumOptions[index].value;

    it("selects the first option of the new enum", async () => {
      expect(page.enumModel()).toBe(options(0).options[0]);

      page.enumSchema.set(options(1));
      await settle();

      expect(page.enumModel()).toBe(options(1).options[0]);
    });

    it("emits null for a nullable enum", async () => {
      page.allowNullableEnum.set(true);
      await settle();
      page.enumModel.set(options(0).options[1] as never);
      await settle();

      page.enumSchema.set(options(1));
      await settle();

      expect(page.enumModel()).toBeNull();
    });

    it("emits an empty array for a multiple enum", async () => {
      page.allowMultipleEnum.set(true);
      await settle();
      page.enumModel.set([options(0).options[1]] as never);
      await settle();

      page.enumSchema.set(options(1));
      await settle();

      expect(page.enumModel()).toEqual([]);
    });
  });

  describe("any schema", () => {
    const schemas: [string, z.ZodType][] = [
      ["Text", TextFormModelSchema],
      ["Link", LinkFormModelSchema],
      ["Array of unions", z.array(z.union([LinkFormModelSchema, TextFormModelSchema]))],
      ["Union", z.union([LinkFormModelSchema, TextFormModelSchema])],
      ["Text", TextFormModelSchema],
      ["String", z.string()],
      ["Text", TextFormModelSchema],
    ];

    it("emits a matching value for every switch, without errors", async () => {
      for (const [label, schema] of schemas) {
        page.anySchemaSchema.set(schema);
        await settle();
        const model = page.anySchemaModel();
        expect(
          checkIfValueMatchesObjectShape(schema, model),
          `${label}: ${JSON.stringify(model)}`,
        ).toBe(true);
      }
      expect(errors.filter((e) => e.includes("NG0"))).toEqual([]);
    });

    it("emits null for a nullable control", async () => {
      page.allowNullableAnySchemaObject.set(true);
      page.anySchemaSchema.set(page.anySchemaOptions[4].value as never); // Text
      await settle();
      expect(page.anySchemaModel()).toBeNull();
    });

    it("still takes input after the switch", async () => {
      page.anySchemaSchema.set(TextFormModelSchema);
      await settle();
      const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
        "mex-zod-field-editor mex-text-editor input",
      )!;
      input.value = "ab";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await settle();
      expect(plain(page.anySchemaModel())).toEqual({ value: "ab", language: null });
    });
  });

  describe("union", () => {
    it("forgets the type the user picked for the previous union", async () => {
      const first = z.union([LinkFormModelSchema, TextFormModelSchema]);
      page.anySchemaSchema.set(first);
      await settle();
      const editor = fixture.debugElement.query(By.directive(ZodUnionFieldEditor))
        .componentInstance as ZodUnionFieldEditor<z.ZodUnion>;
      editor.changeSchema(TextFormModelSchema);
      await settle();
      expect(plain(page.anySchemaModel())).toEqual({ value: "", language: null });

      const second = z.union([z.array(z.string()), z.array(z.number())]);
      page.anySchemaSchema.set(second);
      await settle();

      expect(page.anySchemaModel()).toEqual([]);
      expect(editor["selectedSchema"]()).toBe(second.options[0]);
    });
  });

  describe("object", () => {
    it("emits an empty object of the new schema", async () => {
      page.objectModel.set({ url: "x", title: null, language: "de" } as never);
      page.objectSchema.set(page.objectOptions[2].value as never); // Text
      await settle();
      expect(checkIfValueMatchesObjectShape(page.objectOptions[2].value, page.objectModel())).toBe(
        true,
      );
    });
  });
});
