import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";
import type { FieldTree, ValidationError } from "@angular/forms/signals";
import { By } from "@angular/platform-browser";

import { FieldError } from "../field-error/field-error";
import { FieldErrors } from "./field-errors";

function fakeError(opts: {
  message: string;
  invalid?: boolean;
  touched?: boolean;
}): ValidationError.WithFieldTree {
  const fieldTree = (() => ({
    invalid: () => opts.invalid ?? true,
    touched: () => opts.touched ?? true,
  })) as unknown as FieldTree<unknown>;
  return { kind: "custom", message: opts.message, fieldTree } as ValidationError.WithFieldTree;
}

describe("FieldErrors", () => {
  let fixture: ComponentFixture<FieldErrors>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [FieldErrors] }).compileComponents();
    fixture = TestBed.createComponent(FieldErrors);
    fixture.componentRef.setInput("fieldLabel", "Title");
  });

  function errorCount() {
    return fixture.debugElement.queryAll(By.directive(FieldError)).length;
  }

  it("renders nothing when there are no errors", () => {
    fixture.componentRef.setInput("errors", []);
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.css(".error-container"))).toBeNull();
  });

  it("renders one mex-field-error per visible error", () => {
    fixture.componentRef.setInput("errors", [
      fakeError({ message: "validation.required" }),
      fakeError({ message: "validation.tooShort" }),
    ]);
    fixture.detectChanges();

    expect(errorCount()).toBe(2);
  });

  it("hides errors of untouched fields by default", () => {
    fixture.componentRef.setInput("errors", [fakeError({ message: "a", touched: false })]);
    fixture.detectChanges();

    expect(errorCount()).toBe(0);
  });

  it("shows errors of untouched fields when showErrorsWithoutTouch is true", () => {
    fixture.componentRef.setInput("showErrorsWithoutTouch", true);
    fixture.componentRef.setInput("errors", [fakeError({ message: "a", touched: false })]);
    fixture.detectChanges();

    expect(errorCount()).toBe(1);
  });

  it("hides errors whose field is valid", () => {
    fixture.componentRef.setInput("errors", [fakeError({ message: "a", invalid: false })]);
    fixture.detectChanges();

    expect(errorCount()).toBe(0);
  });

  it("filters per error, based on each error's own field", () => {
    fixture.componentRef.setInput("errors", [
      fakeError({ message: "shown" }),
      fakeError({ message: "hidden", touched: false }),
    ]);
    fixture.detectChanges();

    expect(errorCount()).toBe(1);
    expect(fixture.nativeElement.textContent).toContain("shown");
    expect(fixture.nativeElement.textContent).not.toContain("hidden");
  });

  it("passes the field label on to mex-field-error", () => {
    fixture.componentRef.setInput("errors", [fakeError({ message: "a" })]);
    fixture.detectChanges();

    const child = fixture.debugElement.query(By.directive(FieldError))
      .componentInstance as FieldError;
    expect(child.fieldLabel()).toBe("Title");
  });
});
