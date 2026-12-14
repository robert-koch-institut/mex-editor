import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";
import type z from "zod";

import { ZodEnumFieldEditor } from "./zod-enum-field-editor";

describe("ZodEnumFieldEditor", () => {
  let component: ZodEnumFieldEditor<z.ZodEnum, boolean, boolean>;
  let fixture: ComponentFixture<ZodEnumFieldEditor<z.ZodEnum, boolean, boolean>>;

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
