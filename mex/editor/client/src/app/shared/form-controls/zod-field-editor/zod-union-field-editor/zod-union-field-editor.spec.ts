import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";
import type z from "zod";

import { ZodUnionFieldEditor } from "./zod-union-field-editor";

describe("ZodUnionFieldEditor", () => {
  let component: ZodUnionFieldEditor<z.ZodUnion, boolean>;
  let fixture: ComponentFixture<ZodUnionFieldEditor<z.ZodUnion, boolean>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ZodUnionFieldEditor],
    }).compileComponents();

    fixture = TestBed.createComponent(ZodUnionFieldEditor);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
