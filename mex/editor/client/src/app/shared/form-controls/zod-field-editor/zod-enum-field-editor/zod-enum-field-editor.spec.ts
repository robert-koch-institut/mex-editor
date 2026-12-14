import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";

import { ZodEnumFieldEditor } from "./zod-enum-field-editor";

describe("ZodEnumFieldEditor", () => {
  let component: ZodEnumFieldEditor;
  let fixture: ComponentFixture<ZodEnumFieldEditor>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ZodEnumFieldEditor],
    }).compileComponents();

    fixture = TestBed.createComponent(ZodEnumFieldEditor);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
