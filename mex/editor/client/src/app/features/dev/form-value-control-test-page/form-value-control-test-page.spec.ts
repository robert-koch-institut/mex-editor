import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";

import { FormValueControlTestPage } from "./form-value-control-test-page";

describe("FormValueControlTestPage", () => {
  let component: FormValueControlTestPage;
  let fixture: ComponentFixture<FormValueControlTestPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormValueControlTestPage],
    }).compileComponents();

    fixture = TestBed.createComponent(FormValueControlTestPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
