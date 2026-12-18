import { Pipe, type PipeTransform } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import type { FieldTree, ValidationError } from "@angular/forms/signals";
import { TranslocoService, TranslocoTestingModule } from "@jsverse/transloco";

import { ValidationErrorMessagePipe } from "../pipes/validation-error-message-pipe";
import { FieldError } from "./field-error";

/** Isolates FieldError from the real mapping of validation errors to message keys. */
@Pipe({ name: "validationErrorMessage" })
class StubValidationErrorMessagePipe implements PipeTransform {
  transform() {
    return { msgKey: "test.key", params: { min: 3 } };
  }
}

/** Minimal field tree: just enough for readFieldMetadata (field(), hasMetadata, metadata). */
function fakeFieldTree(labelKey?: string) {
  return (() => ({
    hasMetadata: () => labelKey !== undefined,
    metadata: () => () => labelKey,
  })) as unknown as FieldTree<unknown>;
}

describe("FieldError", () => {
  let fixture: ComponentFixture<FieldError>;

  beforeEach(async () => {
    TestBed.overrideComponent(FieldError, {
      remove: { imports: [ValidationErrorMessagePipe] },
      add: { imports: [StubValidationErrorMessagePipe] },
    });
    await TestBed.configureTestingModule({
      imports: [
        FieldError,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {
              // eslint-disable-next-line @typescript-eslint/naming-convention
              "test.key": "{{field}} needs {{min}}",
              // eslint-disable-next-line @typescript-eslint/naming-convention
              "fields.name": "Name",
            },
          },
          translocoConfig: { availableLangs: ["en"], defaultLang: "en" },
          preloadLangs: true,
        }),
      ],
    }).compileComponents();
    TestBed.inject(TranslocoService).setActiveLang("en");
  });

  async function render(inputs: { fieldLabel?: string; labelKey?: string }) {
    fixture = TestBed.createComponent(FieldError);
    fixture.componentRef.setInput("error", {
      kind: "minLength",
      fieldTree: fakeFieldTree(inputs.labelKey),
    } as ValidationError.WithFieldTree);
    if (inputs.fieldLabel !== undefined) {
      fixture.componentRef.setInput("fieldLabel", inputs.fieldLabel);
    }
    await fixture.whenStable();
  }

  it("translates the message key with the error params and the field label", async () => {
    await render({ fieldLabel: "Name" });

    expect(fixture.nativeElement.querySelector(".error").textContent.trim()).toBe("Name needs 3");
  });

  it("falls back to the translated labelKey from the field metadata if no fieldLabel is given", async () => {
    await render({ labelKey: "fields.name" });

    expect(fixture.nativeElement.querySelector(".error").textContent.trim()).toBe("Name needs 3");
  });
});
