import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";

import { ZodUnionFieldEditor } from "./zod-union-field-editor";

describe("ZodUnionFieldEditor", () => {
  let component: ZodUnionFieldEditor;
  let fixture: ComponentFixture<ZodUnionFieldEditor>;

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
