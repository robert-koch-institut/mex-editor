import { ComponentFixture, TestBed } from "@angular/core/testing";
import { ZodFieldEditorTestPage } from "./zod-field-editor-test-page";

describe("ZodFieldEditorTestPage", () => {
  let component: ZodFieldEditorTestPage;
  let fixture: ComponentFixture<ZodFieldEditorTestPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ZodFieldEditorTestPage],
    }).compileComponents();

    fixture = TestBed.createComponent(ZodFieldEditorTestPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
