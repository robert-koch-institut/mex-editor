import { Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { disabled, form, FormField } from "@angular/forms/signals";
import { By } from "@angular/platform-browser";
import { TranslocoTestingModule } from "@jsverse/transloco";

import { ConceptLookups } from "../concept-lookups.service";
import { asLinkLanguage, type LinkFormModel } from "../models";
import { LinkLanguageSchema } from "../models/generated/shared";
import type { MaybeNull } from "../nullable-form-value-control";
import { LinkEditor } from "./link-editor";
import { LinkLanguageMenu } from "./link-language-menu/link-language-menu";

@Component({
  imports: [FormField, LinkEditor],
  template: `<mex-link-editor [formField]="f.link" [nullable]="nullable()" />`,
})
class HostComponent {
  readonly model = signal<{ link: MaybeNull<LinkFormModel> }>({
    link: { url: "https://example.org", title: null, language: null },
  });
  readonly nullable = signal(false);
  readonly isDisabled = signal(false);
  readonly f = form(this.model, (p) => disabled(p.link, { when: () => this.isDisabled() }));
}

const conceptOptionsStub = {
  linkLanguageOptions: () => [
    { value: asLinkLanguage("de"), label: "German", data: asLinkLanguage("de") },
    { value: asLinkLanguage("en"), label: "English", data: asLinkLanguage("en") },
  ],
};

describe("LinkEditor", () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        HostComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {} },
          translocoConfig: { availableLangs: ["en"], defaultLang: "en" },
        }),
      ],
      providers: [{ provide: ConceptLookups, useValue: conceptOptionsStub }],
    }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  const urlInput = () => el.querySelector<HTMLInputElement>("input[type=url]")!;
  const titleInput = () => el.querySelectorAll<HTMLInputElement>("input")[1];
  const type = async (input: HTMLInputElement, text: string) => {
    input.value = text;
    input.dispatchEvent(new Event("input"));
    await fixture.whenStable();
  };

  it("shows the value in the inputs", () => {
    expect(urlInput().value).toBe("https://example.org");
    expect(titleInput().value).toBe("");
  });

  it("writes edits back to the model", async () => {
    await type(titleInput(), "Example");
    expect(host.model().link).toEqual({
      url: "https://example.org",
      title: "Example",
      language: null,
    });
  });

  it("writes the language selected in the menu", async () => {
    const lang = Object.values(LinkLanguageSchema.def.entries)[0];
    fixture.debugElement
      .query(By.directive(LinkLanguageMenu))
      .componentInstance.languageSelected.emit(lang);
    await fixture.whenStable();
    expect(host.model().link?.language).toBe(lang);
  });

  it("sets null when all fields are emptied and nullable", async () => {
    host.nullable.set(true);
    await type(urlInput(), "");
    expect(host.model().link).toBeNull();
  });

  it("keeps an empty link object when all fields are emptied and not nullable", async () => {
    await type(urlInput(), "");
    expect(host.model().link).toEqual({ url: "", title: null, language: null });
  });

  it("updates the inputs when the model changes from outside", async () => {
    host.model.set({ link: { url: "https://other.org", title: "Other", language: null } });
    await fixture.whenStable();
    expect(urlInput().value).toBe("https://other.org");
    expect(titleInput().value).toBe("Other");
  });

  it("disables the inputs when the field is disabled", async () => {
    host.isDisabled.set(true);
    await fixture.whenStable();
    expect(urlInput().disabled).toBe(true);
    expect(titleInput().disabled).toBe(true);
  });
});
