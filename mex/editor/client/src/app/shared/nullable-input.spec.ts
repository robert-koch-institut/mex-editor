import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { disabled, form, FormField, required } from "@angular/forms/signals";
import {
  MatFormField,
  MatFormFieldControl,
  MatFormFieldModule,
} from "@angular/material/form-field";
import { MatInput } from "@angular/material/input";
import { By } from "@angular/platform-browser";

import { NullableInput } from "./nullable-input";

interface Model {
  name: string | null;
}

@Component({
  imports: [FormField, MatFormFieldModule, NullableInput],
  template: `
    <mat-form-field>
      <mat-label>Name</mat-label>
      <input mexNullableInput placeholder="Platzhalter" [formField]="f.name" />
    </mat-form-field>
  `,
})
class NoTypeHost {
  readonly model = signal<Model>({ name: null });
  readonly isDisabled = signal(false);
  readonly f = form(this.model, (p) => {
    required(p.name);
    disabled(p.name, { when: () => this.isDisabled() });
  });
}

@Component({
  imports: [FormField, MatFormFieldModule, NullableInput],
  template: `
    <mat-form-field>
      <mat-label>Name</mat-label>
      <input type="text" mexNullableInput [formField]="f.name" />
    </mat-form-field>
  `,
})
class TextTypeHost {
  readonly model = signal<Model>({ name: "start" });
  readonly f = form(this.model);
}

function type(el: HTMLInputElement, text: string) {
  el.value = text;
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

// eslint-disable-next-line max-lines-per-function
describe("NullableInput", () => {
  it("matching without type attribute and combines MatInput + NullableInput", async () => {
    const fx = TestBed.createComponent(NoTypeHost);
    await fx.whenStable();
    const de = fx.debugElement.query(By.css("input"));
    expect(de.injector.get(NullableInput)).toBeTruthy();
    expect(de.injector.get(MatInput)).toBeTruthy();
    expect(de.nativeElement.classList.contains("mat-mdc-form-field-input-control")).toBe(true);
    expect(de.nativeElement.getAttribute("placeholder")).toBe("Platzhalter");
  });

  it('matches type="text"', async () => {
    const fx = TestBed.createComponent(TextTypeHost);
    await fx.whenStable();
    const de = fx.debugElement.query(By.css("input"));
    expect(de.injector.get(NullableInput)).toBeTruthy();
    expect(de.nativeElement.value).toBe("start");
  });

  it("null -> empty field; Input -> string; clearing -> null", async () => {
    const fx = TestBed.createComponent(NoTypeHost);
    await fx.whenStable();
    const el: HTMLInputElement = fx.nativeElement.querySelector("input");
    expect(el.value).toBe("");
    type(el, "abc");
    await fx.whenStable();
    expect(fx.componentInstance.model().name).toBe("abc");
    expect(
      fx.componentInstance.f
        .name()
        .errors()
        .filter((e) => e.kind !== "required"),
    ).toEqual([]);
    type(el, "");
    await fx.whenStable();
    expect(fx.componentInstance.model().name).toBeNull();
  });

  it("Modell -> DOM (programmaticly)", async () => {
    const fx = TestBed.createComponent(NoTypeHost);
    await fx.whenStable();
    const el: HTMLInputElement = fx.nativeElement.querySelector("input");
    fx.componentInstance.model.set({ name: "x" });
    await fx.whenStable();
    expect(el.value).toBe("x");
    fx.componentInstance.f.name().value.set(null);
    await fx.whenStable();
    expect(el.value).toBe("");
    fx.componentInstance.f.name().value.set("");
    await fx.whenStable();
    expect(el.value).toBe("");
  });

  it("mat-form-field uses NullableInput as MatFormFieldControl", async () => {
    const fx = TestBed.createComponent(NoTypeHost);
    await fx.whenStable();
    const input = fx.debugElement.query(By.css("input"));
    const mex = input.injector.get(NullableInput);
    expect(input.injector.get(MatFormFieldControl)).toBe(mex);
    const ff = fx.debugElement.query(By.directive(MatFormField)).componentInstance;
    expect(ff._control).toBe(mex);
    expect(ff._control.ngField).toBe(fx.componentInstance.f.name);
    expect(
      fx.nativeElement
        .querySelector("mat-form-field")
        .classList.contains("mat-mdc-form-field-type-mat-input"),
    ).toBe(true);
  });

  it("Label swims with value and not on null", async () => {
    const fx = TestBed.createComponent(NoTypeHost);
    await fx.whenStable();
    const el: HTMLInputElement = fx.nativeElement.querySelector("input");
    const label: HTMLElement = fx.nativeElement.querySelector("label");
    const floating = () => label.classList.contains("mdc-floating-label--float-above");
    expect(floating()).toBe(false);
    fx.componentInstance.model.set({ name: "x" });
    await fx.whenStable();
    expect(floating()).toBe(true);
    fx.componentInstance.model.set({ name: null });
    await fx.whenStable();
    expect(floating()).toBe(false);
    type(el, "abc");
    await fx.whenStable();
    expect(floating()).toBe(true);
    type(el, "");
    await fx.whenStable();
    expect(floating()).toBe(false);
  });

  it("required/disabled/touched/errors", async () => {
    const fx = TestBed.createComponent(NoTypeHost);
    await fx.whenStable();
    const el: HTMLInputElement = fx.nativeElement.querySelector("input");
    const ff: HTMLElement = fx.nativeElement.querySelector("mat-form-field");
    expect(el.required).toBe(true);
    expect(el.disabled).toBe(false);
    expect(ff.classList.contains("mat-form-field-invalid")).toBe(false);
    expect(fx.componentInstance.f.name().touched()).toBe(false);
    el.dispatchEvent(new Event("blur"));
    await fx.whenStable();
    expect(fx.componentInstance.f.name().touched()).toBe(true);
    expect(ff.classList.contains("mat-form-field-invalid")).toBe(true);
    type(el, "ok");
    await fx.whenStable();
    expect(ff.classList.contains("mat-form-field-invalid")).toBe(false);
    fx.componentInstance.isDisabled.set(true);
    await fx.whenStable();
    expect(el.disabled).toBe(true);
    expect(ff.classList.contains("mat-form-field-disabled")).toBe(true);
  });

  it("onContainerClick focus the input", async () => {
    const fx = TestBed.createComponent(NoTypeHost);
    document.body.appendChild(fx.nativeElement);
    await fx.whenStable();
    const el: HTMLInputElement = fx.nativeElement.querySelector("input");
    fx.debugElement
      .query(By.css("input"))
      .injector.get(NullableInput)
      .onContainerClick(new MouseEvent("click"));
    expect(document.activeElement).toBe(el);
  });
});
