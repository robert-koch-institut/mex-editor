import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";
import type z from "zod";

import { ZodArrayFieldEditor } from "./zod-array-field-editor";

describe("ZodArrayFieldEditor", () => {
  let component: ZodArrayFieldEditor<z.ZodArray, boolean>;
  let fixture: ComponentFixture<ZodArrayFieldEditor<z.ZodArray, boolean>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ZodArrayFieldEditor],
    }).compileComponents();

    fixture = TestBed.createComponent(ZodArrayFieldEditor);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
