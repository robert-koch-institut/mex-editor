import { TestbedHarnessEnvironment } from "@angular/cdk/testing/testbed";
import { Component, signal } from "@angular/core";
import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";
import { form, FormField } from "@angular/forms/signals";
import { MatSelectHarness } from "@angular/material/select/testing";
import { TranslocoService, TranslocoTestingModule } from "@jsverse/transloco";
import { beforeEach, describe, expect, it } from "vitest";
import z from "zod";

import type { LinkFormModel, TextFormModel } from "../../../models";
import { LinkFormModelSchema, TextFormModelSchema } from "../../../models";
import { ZodUnionFieldEditor } from "./zod-union-field-editor";

type TestModel = LinkFormModel | TextFormModel | null;

const unionSchema = z.union([LinkFormModelSchema, TextFormModelSchema]);

@Component({
  imports: [FormField, ZodUnionFieldEditor],
  template: `
    <mex-zod-union-field-editor
      [formField]="unionForm"
      [nullable]="allowNullable()"
      [schema]="schema()"
    />
  `,
})
class TestHost {
  readonly schema = signal<z.ZodUnion>(unionSchema);
  readonly allowNullable = signal(false);
  readonly unionModel = signal<TestModel>(null);
  readonly unionForm = form(this.unionModel);
}

// eslint-disable-next-line max-lines-per-function
describe("ZodUnionFieldEditor", () => {
  let fixture: ComponentFixture<TestHost>;
  let host: TestHost;
  let select: MatSelectHarness;

  const sortedKeys = (value: TestModel): string[] => Object.keys(value ?? {}).sort();

  const fieldEditorCount = (): number =>
    (fixture.nativeElement as HTMLElement).querySelectorAll("mex-zod-field-editor").length;

  const optionTexts = async (): Promise<string[]> => {
    await select.open();
    const options = await select.getOptions();
    const texts = await Promise.all(options.map((option) => option.getText()));
    await select.close();
    return texts;
  };

  const createHost = async (nullable: boolean): Promise<void> => {
    fixture = TestBed.createComponent(TestHost);
    host = fixture.componentInstance;
    host.allowNullable.set(nullable);
    fixture.detectChanges();
    await fixture.whenStable();
    select = await TestbedHarnessEnvironment.loader(fixture).getHarness(MatSelectHarness);
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        TestHost,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {
              // eslint-disable-next-line @typescript-eslint/naming-convention
              "zod-union-field-editor": {
                // eslint-disable-next-line @typescript-eslint/naming-convention
                "type-select": { label: "Type", null: "None" },
              },
            },
          },
          translocoConfig: { availableLangs: ["en"], defaultLang: "en" },
        }),
      ],
    });
    TestBed.inject(TranslocoService).setActiveLang("en");
  });

  describe("non-nullable", () => {
    beforeEach(() => createHost(false));

    it("offers one option per union member, labelled by the schema title", async () => {
      expect(await optionTexts()).toEqual(["Link", "Text"]);
    });

    it("resets the model to an empty value of the new schema when the option changes", async () => {
      await select.clickOptions({ text: "Text" });
      await fixture.whenStable();

      expect(fieldEditorCount()).toBe(1);
      expect(sortedKeys(host.unionModel())).toEqual(Object.keys(TextFormModelSchema.shape).sort());
    });
  });

  describe("nullable", () => {
    beforeEach(() => createHost(true));

    it("adds a null option in front of the union members", async () => {
      expect(await optionTexts()).toEqual(["None", "Link", "Text"]);
    });

    it("starts with null and renders no inner editor", () => {
      expect(host.unionModel()).toBeNull();
      expect(fieldEditorCount()).toBe(0);
    });

    it("renders the inner editor after selecting a schema", async () => {
      await select.clickOptions({ text: "Link" });
      await fixture.whenStable();

      expect(fieldEditorCount()).toBe(1);
    });

    it("goes back to null and removes the inner editor when null is selected again", async () => {
      await select.clickOptions({ text: "Link" });
      await fixture.whenStable();
      await select.clickOptions({ text: "None" });
      await fixture.whenStable();

      expect(host.unionModel()).toBeNull();
      expect(fieldEditorCount()).toBe(0);
    });
  });

  describe("schema change", () => {
    const changeSchema = async (schema: z.ZodUnion): Promise<void> => {
      host.schema.set(schema);
      fixture.detectChanges();
      await fixture.whenStable();
    };
    // no title, so it never shows up as a label of its own
    const otherSchema = z.object({ other: z.string() });

    describe("non-nullable", () => {
      beforeEach(async () => {
        await createHost(false);
        await select.clickOptions({ text: "Text" });
        await fixture.whenStable();
      });

      it("keeps a value that fits the new union and shows the right option", async () => {
        await changeSchema(z.union([TextFormModelSchema, LinkFormModelSchema]));

        expect(sortedKeys(host.unionModel())).toEqual(
          Object.keys(TextFormModelSchema.shape).sort(),
        );
        expect(await select.getValueText()).toBe("Text");
      });

      it("emits the empty value of the first member if the value does not fit", async () => {
        await changeSchema(z.union([LinkFormModelSchema, otherSchema]));

        expect(sortedKeys(host.unionModel())).toEqual(
          Object.keys(LinkFormModelSchema.shape).sort(),
        );
        // the type picked before belonged to the previous union
        expect(await select.getValueText()).toBe("Link");
      });
    });

    describe("nullable", () => {
      it("emits null and renders no inner editor if the value does not fit", async () => {
        await createHost(true);
        await select.clickOptions({ text: "Link" });
        await fixture.whenStable();

        await changeSchema(z.union([TextFormModelSchema, otherSchema]));

        expect(host.unionModel()).toBeNull();
        // the type picked before belonged to the previous union
        expect(fieldEditorCount()).toBe(0);
      });
    });
  });
});
