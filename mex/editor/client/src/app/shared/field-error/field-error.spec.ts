import { Pipe, type PipeTransform } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import type { ValidationError } from "@angular/forms/signals";
import { TranslocoService, TranslocoTestingModule } from "@jsverse/transloco";

import { ValidationErrorMessagePipe } from "../pipes/validation-error-message-pipe";
import { FieldError } from "./field-error";

@Pipe({ name: "validationErrorMessage" })
class StubValidationErrorMessagePipe implements PipeTransform {
  transform = () => ({ msgKey: "test.key", params: { min: 3 } });
}

describe("FieldError", () => {
  it("translates the message key with the error params and the field label", async () => {
    TestBed.overrideComponent(FieldError, {
      remove: { imports: [ValidationErrorMessagePipe] },
      add: { imports: [StubValidationErrorMessagePipe] },
    });

    TestBed.configureTestingModule({
      imports: [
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
    });

    TestBed.inject(TranslocoService).setActiveLang("en");

    const fixture = TestBed.createComponent(FieldError);
    fixture.componentRef.setInput("error", { kind: "minLength" } as ValidationError.WithFieldTree);
    fixture.componentRef.setInput("fieldLabel", "Name");
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector(".error").textContent.trim()).toBe("Name needs 3");
  });
});
