import { Component, signal, viewChild } from "@angular/core";
import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";
import type { SchemaPath } from "@angular/forms/signals";
import { form, FormField } from "@angular/forms/signals";
import { TranslocoTestingModule } from "@jsverse/transloco";
import { beforeEach, describe, expect, it } from "vitest";
import z from "zod";

import { TextFormModelSchema } from "../../../models";
import { validateZodSchema } from "../../../models/validate-zod-schema";
import { ZodFieldEditor } from "../zod-field-editor";

@Component({
  imports: [FormField, ZodFieldEditor],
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
  readonly editor = viewChild.required(ZodFieldEditor);
}

describe("ZodArrayFieldEditor with nullable object items", () => {
  let fixture: ComponentFixture<TestHost>;
  let host: TestHost;
  let errors: unknown[];

  const settle = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const root = (): HTMLElement => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    errors = [];
    const originalError = console.error;
    console.error = (...args: unknown[]) => {
      errors.push(args);
      originalError(...args);
    };
    TestBed.configureTestingModule({
      imports: [
        TestHost,
        TranslocoTestingModule.forRoot({
          langs: { en: { array: { item: { label: "Item {{ index }}" } } } },
          translocoConfig: { availableLangs: ["en"], defaultLang: "en" },
        }),
      ],
    });
    fixture = TestBed.createComponent(TestHost);
    host = fixture.componentInstance;
    await settle();
  });

  it("keeps focus in the input while the item flips between null and object", async () => {
    root().querySelector<HTMLButtonElement>(".array-field > button")?.click();
    await settle();
    root().querySelector<HTMLInputElement>("mex-text-editor input")!.focus();
    const input = root().querySelector<HTMLInputElement>("mex-text-editor input")!;
    input.value = "h";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    expect(document.activeElement).toBe(root().querySelector("mex-text-editor input"));
  });

  it("does not throw an orphan error when typing into a new null item", async () => {
    // add an item (null for a nullable element schema)
    const addButton = root().querySelector<HTMLButtonElement>(".array-field > button");
    addButton?.click();
    await settle();
    expect(root().querySelectorAll("mex-text-editor").length).toBe(1);

    // typing switches the item slot from null to an object
    const input = root().querySelector<HTMLInputElement>("mex-text-editor input");
    expect(input).not.toBeNull();
    input!.value = "hello";
    input!.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();

    const orphan = errors.filter((e) => String(e).includes("NG0190"));
    expect(orphan).toEqual([]);
    // Signal Forms attaches a tracking symbol to object items, JSON drops it
    expect(JSON.parse(JSON.stringify(host.model()))).toEqual([{ value: "hello", language: null }]);
    expect(root().querySelector<HTMLInputElement>("mex-text-editor input")?.value).toBe("hello");

    // clearing the text must not flip the item back to null either
    const again = root().querySelector<HTMLInputElement>("mex-text-editor input");
    again!.value = "";
    again!.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    expect(errors.filter((e) => String(e).includes("NG0190"))).toEqual([]);
    expect(root().querySelectorAll("mex-text-editor").length).toBe(1);
  });
});
