import type { Type } from "@angular/core";
import { Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { disabled, form, FormField } from "@angular/forms/signals";
import { applyEach, required } from "@angular/forms/signals";
import { By } from "@angular/platform-browser";
import { TranslocoTestingModule } from "@jsverse/transloco";

import type { LinkFormModel } from "../../models";
import { LinkLanguageSchema } from "../../models/generated/shared";
import { LinkEditor } from "./link-editor";
import { LinkLanguageMenu } from "./link-language-menu/link-language-menu";

@Component({
  imports: [FormField, LinkEditor],
  template: `<mex-link-editor [formField]="f.link" [nullable]="nullable()" />`,
})
class HostComponent {
  readonly model = signal<{ link: LinkFormModel | null }>({
    link: { url: "https://example.org", title: null, language: null },
  });
  readonly nullable = signal(false);
  readonly isDisabled = signal(false);
  readonly f = form(this.model, (p) => disabled(p.link, { when: () => this.isDisabled() }));
}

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

  it("keeps every typed character, including the first, of an empty nullable link", async () => {
    host.nullable.set(true);
    host.model.set({ link: null });
    await fixture.whenStable();

    await type(urlInput(), "h");
    expect(host.model().link).toEqual({ url: "h", title: null, language: null });
    await type(titleInput(), "t");
    expect(host.model().link).toEqual({ url: "h", title: "t", language: null });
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

@Component({
  imports: [FormField, LinkEditor],
  template: `<mex-link-editor [formField]="f.profile.link" />`,
})
class NestedObjectHost {
  readonly model = signal<{ profile: { name: string; link: LinkFormModel } }>({
    profile: { name: "A", link: { url: "", title: null, language: null } },
  });
  readonly f = form(this.model, (p) => {
    required(p.profile.link.url);
  });
}

@Component({
  imports: [FormField, LinkEditor],
  template: `
    @for (link of f.links; track link) {
      <mex-link-editor [formField]="link" />
    }
  `,
})
class NestedArrayHost {
  readonly model = signal<{ links: LinkFormModel[] }>({
    links: [
      { url: "https://example.org", title: null, language: null },
      { url: "", title: null, language: null },
    ],
  });
  readonly f = form(this.model, (p) => {
    applyEach(p.links, (item) => required(item.url));
  });
}

describe("LinkEditor nested in other forms", () => {
  const create = async <T extends { f: unknown }>(hostType: Type<T>) => {
    await TestBed.configureTestingModule({
      imports: [
        hostType,
        TranslocoTestingModule.forRoot({
          langs: { en: {} },
          translocoConfig: { availableLangs: ["en"], defaultLang: "en" },
        }),
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(hostType);
    await fixture.whenStable();
    return fixture;
  };

  it("focuses the url input of a link nested in an object via errorSummary", async () => {
    const fixture = await create(NestedObjectHost);
    const errors = fixture.componentInstance.f().errorSummary();
    expect(errors).toHaveLength(1);

    errors[0].fieldTree().focusBoundControl();

    const input = fixture.nativeElement.querySelector("input[type=url]");
    expect(document.activeElement).toBe(input);
  });

  it("focuses the url input of the invalid link nested in an array via errorSummary", async () => {
    const fixture = await create(NestedArrayHost);
    const errors = fixture.componentInstance.f().errorSummary();
    expect(errors).toHaveLength(1);

    errors[0].fieldTree().focusBoundControl();

    const inputs = fixture.nativeElement.querySelectorAll("input[type=url]");
    expect(inputs).toHaveLength(2);
    expect(document.activeElement).toBe(inputs[1]);
  });
});
