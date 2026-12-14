import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";
import type z from "zod";

import { ZodFieldEditor } from "./zod-field-editor";

describe("ZodFieldEditor", () => {
  let component: ZodFieldEditor<z.ZodType, boolean>;
  let fixture: ComponentFixture<ZodFieldEditor<z.ZodType, boolean>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ZodFieldEditor],
    }).compileComponents();

    fixture = TestBed.createComponent(ZodFieldEditor);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
