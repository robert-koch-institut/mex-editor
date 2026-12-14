import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";
import type z from "zod";

import { ZodObjectFieldEditor } from "./zod-object-field-editor";

describe("ZodObjectFieldEditor", () => {
  let component: ZodObjectFieldEditor<z.ZodObject, boolean>;
  let fixture: ComponentFixture<ZodObjectFieldEditor<z.ZodObject, boolean>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ZodObjectFieldEditor],
    }).compileComponents();

    fixture = TestBed.createComponent(ZodObjectFieldEditor);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
