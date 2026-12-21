import { Component, signal } from "@angular/core";
import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";
import type { SchemaPath } from "@angular/forms/signals";
import { form, FormField } from "@angular/forms/signals";
import { beforeEach, describe, expect, it } from "vitest";
import type z from "zod";

import { LinkFormModelSchema, TextFormModelSchema } from "../../../models";
import { validateZodSchema } from "../../zod-validate-schema";
import { ZodObjectFieldEditor } from "./zod-object-field-editor";

type TestModel = Record<string, unknown> | null;

@Component({
  imports: [FormField, ZodObjectFieldEditor],
  template: `
    <mex-zod-object-field-editor
      [formField]="objectForm"
      [nullable]="allowNullable()"
      [schema]="objectSchema()"
    />
  `,
})
class TestHost {
  readonly objectSchema = signal<z.ZodObject>(LinkFormModelSchema);
  readonly allowNullable = signal(false);
  readonly objectModel = signal<TestModel>(null);
  readonly objectForm = form(this.objectModel, (path) => {
    validateZodSchema(
      path as SchemaPath<unknown>,
      () => this.objectSchema(),
      // a nullable control may stay null
      (value) => value === null && this.allowNullable(),
    );
  });
}

describe("ZodObjectFieldEditor", () => {
  let fixture: ComponentFixture<TestHost>;
  let host: TestHost;

  const settle = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  const sortedKeys = (value: TestModel): string[] => Object.keys(value ?? {}).sort();

  const fieldEditorCount = (): number =>
    (fixture.nativeElement as HTMLElement).querySelectorAll("mex-zod-field-editor").length;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [TestHost] });
    fixture = TestBed.createComponent(TestHost);
    host = fixture.componentInstance;
    await settle();
  });

  it("renders one field editor per schema key", () => {
    expect(fieldEditorCount()).toBe(Object.keys(LinkFormModelSchema.shape).length);
  });

  it("initializes a non-nullable object with an empty value instead of null", () => {
    expect(host.objectModel()).not.toBeNull();
    expect(sortedKeys(host.objectModel())).toEqual(Object.keys(LinkFormModelSchema.shape).sort());
  });

  it("initializes a nullable object with null", async () => {
    host.allowNullable.set(true);
    // the reset runs on schema change, so trigger it after enabling nullable
    host.objectSchema.set(TextFormModelSchema);
    await settle();

    expect(host.objectModel()).toBeNull();
  });

  it("keeps every typed character, including the first, of an empty nullable object", async () => {
    host.allowNullable.set(true);
    host.objectSchema.set(TextFormModelSchema);
    await settle();
    expect(host.objectModel()).toBeNull();

    for (const typed of ["a", "ab"]) {
      const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
        "mex-string-editor input",
      )!;
      input.value = typed;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await settle();
      expect(host.objectModel()).toEqual({ value: typed, language: null });
    }
  });

  it("resets model and rendered fields when the schema changes", async () => {
    host.objectSchema.set(TextFormModelSchema);
    await settle();

    expect(fieldEditorCount()).toBe(Object.keys(TextFormModelSchema.shape).length);
    expect(sortedKeys(host.objectModel())).toEqual(Object.keys(TextFormModelSchema.shape).sort());
  });

  it("is invalid while required fields are empty", () => {
    expect(host.objectForm().valid()).toBe(false);
  });

  it("is valid once all required fields have valid values", async () => {
    host.objectModel.update((model) => ({ ...model, url: "https://example.com" }));
    await settle();

    expect(host.objectForm().valid()).toBe(true);
  });

  it("accepts null when nullable is enabled", async () => {
    host.allowNullable.set(true);
    host.objectSchema.set(TextFormModelSchema);
    await settle();

    expect(host.objectModel()).toBeNull();
    expect(host.objectForm().valid()).toBe(true);
  });

  it("rejects null when nullable is disabled", async () => {
    host.objectModel.set(null);
    await settle();

    expect(host.objectForm().valid()).toBe(false);
  });
});
