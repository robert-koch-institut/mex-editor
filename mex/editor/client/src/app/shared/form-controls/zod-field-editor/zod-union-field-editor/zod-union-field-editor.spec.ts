import { TestbedHarnessEnvironment } from "@angular/cdk/testing/testbed";
import { Component, signal } from "@angular/core";
import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";
import { form, FormField } from "@angular/forms/signals";
import { MatSelectHarness } from "@angular/material/select/testing";
import { TranslocoTestingModule } from "@jsverse/transloco";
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
      [schema]="schema"
    />
  `,
})
class TestHost {
  readonly schema = unionSchema;
  readonly allowNullable = signal(false);
  readonly unionModel = signal<TestModel>(null);
  readonly unionForm = form(this.unionModel);
}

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
  });

  describe("non-nullable", () => {
    beforeEach(() => createHost(false));

    it("offers one option per union member, labelled by the schema title", async () => {
      expect(await optionTexts()).toEqual(["Link", "Text"]);
    });

    it("preselects the first option and initializes an empty value for it", () => {
      expect(fieldEditorCount()).toBe(1);
      expect(host.unionModel()).not.toBeNull();
      expect(sortedKeys(host.unionModel())).toEqual(Object.keys(LinkFormModelSchema.shape).sort());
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
});
