import { Component, signal, viewChild } from "@angular/core";
import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";
import { form, FormField } from "@angular/forms/signals";
import { describe, expect, it } from "vitest";

import { NumberEditor } from "./number-editor";

@Component({
  imports: [FormField, NumberEditor],
  template: `<mex-number-editor [formField]="f.amount" [nullable]="true" />`,
})
class NullableHost {
  readonly model = signal<{ amount: number | null }>({ amount: null });
  readonly f = form(this.model);
  readonly editor = viewChild.required(NumberEditor);
}

@Component({
  imports: [FormField, NumberEditor],
  template: `<mex-number-editor [formField]="f.amount" [nullable]="false" />`,
})
class NonNullableHost {
  readonly model = signal<{ amount: number }>({ amount: 5 });
  readonly f = form(this.model);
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

describe("NumberEditor (nullable)", () => {
  it("renders null as an empty input", async () => {
    const fixture = await create(NullableHost);
    expect(getInput(fixture).value).toBe("");
  });

  it("writes parsed numbers to the model", async () => {
    const fixture = await create(NullableHost);
    const input = getInput(fixture);
    await typeInto(fixture, input, "12");
    expect(fixture.componentInstance.model().amount).toBe(12);
    await typeInto(fixture, input, "1.5");
    expect(fixture.componentInstance.model().amount).toBe(1.5);
    await typeInto(fixture, input, "-3");
    expect(fixture.componentInstance.model().amount).toBe(-3);
  });

  it("writes null when the input is cleared", async () => {
    const fixture = await create(NullableHost);
    const input = getInput(fixture);
    await typeInto(fixture, input, "7");
    await typeInto(fixture, input, "");
    expect(fixture.componentInstance.model().amount).toBeNull();
  });

  it("does not overwrite the input with the number it already shows", async () => {
    const fixture = await create(NullableHost);
    const input = getInput(fixture);
    await typeInto(fixture, input, "1.50");
    expect(fixture.componentInstance.model().amount).toBe(1.5);
    expect(input.value).toBe("1.50");
  });

  it("reflects external model changes in the input", async () => {
    const fixture = await create(NullableHost);
    fixture.componentInstance.model.set({ amount: 42 });
    await fixture.whenStable();
    expect(getInput(fixture).value).toBe("42");

    fixture.componentInstance.model.set({ amount: null });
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
    fixture.componentInstance.f.amount().focusBoundControl();
    expect(document.activeElement).toBe(getInput(fixture));
  });
});

describe("NumberEditor (not nullable)", () => {
  it("keeps the last valid value when the input is cleared", async () => {
    const fixture = await create(NonNullableHost);
    expect(getInput(fixture).value).toBe("5");
    await typeInto(fixture, getInput(fixture), "");
    expect(fixture.componentInstance.model().amount).toBe(5);
  });
});
