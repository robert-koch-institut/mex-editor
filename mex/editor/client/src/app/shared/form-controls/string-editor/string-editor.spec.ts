import { Component, signal, viewChild } from "@angular/core";
import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";
import { form, FormField } from "@angular/forms/signals";
import { describe, expect, it } from "vitest";

import { StringEditor } from "./string-editor";

@Component({
  imports: [FormField, StringEditor],
  template: `<mex-string-editor [formField]="f.title" [nullable]="true" />`,
})
class NullableHost {
  readonly model = signal<{ title: string | null }>({ title: null });
  readonly f = form(this.model);
  readonly editor = viewChild.required(StringEditor);
}

@Component({
  imports: [FormField, StringEditor],
  template: `<mex-string-editor [formField]="f.title" [nullable]="false" />`,
})
class NonNullableHost {
  readonly model = signal<{ title: string }>({ title: "initial" });
  readonly f = form(this.model);
  readonly editor = viewChild.required(StringEditor);
}

function getInput(fixture: ComponentFixture<unknown>): HTMLInputElement {
  const input = (fixture.nativeElement as HTMLElement).querySelector("input");
  if (!input) {
    throw new Error("input not found");
  }
  return input;
}

async function typeInto(
  fixture: ComponentFixture<unknown>,
  input: HTMLInputElement,
  text: string,
): Promise<void> {
  input.value = text;
  input.dispatchEvent(new Event("input"));
  await fixture.whenStable();
}

async function create<T>(component: new () => T): Promise<ComponentFixture<T>> {
  const fixture = TestBed.createComponent(component);
  await fixture.whenStable();
  return fixture;
}

describe("StringEditor (nullable)", () => {
  it("renders null as an empty input", async () => {
    const fixture = await create(NullableHost);
    expect(getInput(fixture).value).toBe("");
  });

  it("writes typed text to the model", async () => {
    const fixture = await create(NullableHost);
    await typeInto(fixture, getInput(fixture), "hello");
    expect(fixture.componentInstance.model().title).toBe("hello");
  });

  it("writes null to the model when the text is cleared", async () => {
    const fixture = await create(NullableHost);
    const input = getInput(fixture);
    await typeInto(fixture, input, "hello");
    await typeInto(fixture, input, "");
    expect(fixture.componentInstance.model().title).toBeNull();
  });

  it("does not normalize an initial empty string to null", async () => {
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(NullableHost);
    fixture.componentInstance.model.set({ title: "" });
    await fixture.whenStable();
    expect(fixture.componentInstance.model().title).toBe("");
  });

  it("reflects external model changes in the input", async () => {
    const fixture = await create(NullableHost);
    fixture.componentInstance.model.set({ title: "from outside" });
    await fixture.whenStable();
    expect(getInput(fixture).value).toBe("from outside");

    fixture.componentInstance.model.set({ title: null });
    await fixture.whenStable();
    expect(getInput(fixture).value).toBe("");
  });

  it("focuses the input via focus()", async () => {
    const fixture = await create(NullableHost);
    fixture.componentInstance.editor().focus();
    expect(document.activeElement).toBe(getInput(fixture));
  });

  it("focuses the input via focusBoundControl() on the outer field", async () => {
    const fixture = await create(NullableHost);
    fixture.componentInstance.f.title().focusBoundControl();
    expect(document.activeElement).toBe(getInput(fixture));
  });
});

describe("StringEditor (not nullable)", () => {
  it("writes an empty string, not null, when the text is cleared", async () => {
    const fixture = await create(NonNullableHost);
    await typeInto(fixture, getInput(fixture), "");
    expect(fixture.componentInstance.model().title).toBe("");
  });
});
