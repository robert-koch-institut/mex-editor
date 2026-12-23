import type { Type } from "@angular/core";
import { Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { disabled, form, FormField } from "@angular/forms/signals";
import { applyEach, required } from "@angular/forms/signals";
import { By } from "@angular/platform-browser";
import { TranslocoTestingModule } from "@jsverse/transloco";

import type { TextFormModel } from "../../models";
import { TextLanguageSchema } from "../../models/generated/shared";
import { TextEditor } from "./text-editor";
import { TextLanguageMenu } from "./text-language-menu/text-language-menu";

@Component({
  imports: [FormField, TextEditor],
  template: `<mex-text-editor [formField]="f.text" [nullable]="nullable()" />`,
})
class HostComponent {
  readonly model = signal<{ text: TextFormModel | null }>({
    text: { value: "Hello", language: null },
  });
  readonly nullable = signal(false);
  readonly isDisabled = signal(false);
  readonly f = form(this.model, (p) => disabled(p.text, { when: () => this.isDisabled() }));
}

describe("TextEditor", () => {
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

  const valueInput = () => el.querySelector<HTMLInputElement>("input")!;
  const type = async (input: HTMLInputElement, text: string) => {
    input.value = text;
    input.dispatchEvent(new Event("input"));
    await fixture.whenStable();
  };

  it("shows the value in the input", () => {
    expect(valueInput().value).toBe("Hello");
  });

  it("writes edits back to the model", async () => {
    await type(valueInput(), "Changed");
    expect(host.model().text).toEqual({ value: "Changed", language: null });
  });

  it("writes the language selected in the menu", async () => {
    const lang = Object.values(TextLanguageSchema.def.entries)[0];
    fixture.debugElement
      .query(By.directive(TextLanguageMenu))
      .componentInstance.languageSelected.emit(lang);
    await fixture.whenStable();
    expect(host.model().text?.language).toBe(lang);
  });

  it("sets null when all fields are emptied and nullable", async () => {
    host.nullable.set(true);
    await type(valueInput(), "");
    expect(host.model().text).toBeNull();
  });

  it("keeps an empty text object when all fields are emptied and not nullable", async () => {
    await type(valueInput(), "");
    expect(host.model().text).toEqual({ value: "", language: null });
  });

  it("keeps every typed character, including the first, of an empty nullable text", async () => {
    host.nullable.set(true);
    host.model.set({ text: null });
    await fixture.whenStable();

    await type(valueInput(), "a");
    expect(host.model().text).toEqual({ value: "a", language: null });
    await type(valueInput(), "ab");
    expect(host.model().text).toEqual({ value: "ab", language: null });
  });

  it("updates the input when the model changes from outside", async () => {
    host.model.set({ text: { value: "Other", language: null } });
    await fixture.whenStable();
    expect(valueInput().value).toBe("Other");
  });

  it("disables the input when the field is disabled", async () => {
    host.isDisabled.set(true);
    await fixture.whenStable();
    expect(valueInput().disabled).toBe(true);
  });
});

@Component({
  imports: [FormField, TextEditor],
  template: `<mex-text-editor [formField]="f.profile.text" />`,
})
class NestedObjectHost {
  readonly model = signal<{ profile: { name: string; text: TextFormModel } }>({
    profile: { name: "A", text: { value: "", language: null } },
  });
  readonly f = form(this.model, (p) => {
    required(p.profile.text.value);
  });
}

@Component({
  imports: [FormField, TextEditor],
  template: `
    @for (text of f.texts; track text) {
      <mex-text-editor [formField]="text" />
    }
  `,
})
class NestedArrayHost {
  readonly model = signal<{ texts: TextFormModel[] }>({
    texts: [
      { value: "Hello", language: null },
      { value: "", language: null },
    ],
  });
  readonly f = form(this.model, (p) => {
    applyEach(p.texts, (item) => required(item.value));
  });
}

describe("TextEditor nested in other forms", () => {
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

  it("focuses the value input of a text nested in an object via errorSummary", async () => {
    const fixture = await create(NestedObjectHost);
    const errors = fixture.componentInstance.f().errorSummary();
    expect(errors).toHaveLength(1);

    errors[0].fieldTree().focusBoundControl();

    const input = fixture.nativeElement.querySelector("input");
    expect(document.activeElement).toBe(input);
  });

  it("focuses the value input of the invalid text nested in an array via errorSummary", async () => {
    const fixture = await create(NestedArrayHost);
    const errors = fixture.componentInstance.f().errorSummary();
    expect(errors).toHaveLength(1);

    errors[0].fieldTree().focusBoundControl();

    const inputs = fixture.nativeElement.querySelectorAll("input");
    expect(inputs).toHaveLength(2);
    expect(document.activeElement).toBe(inputs[1]);
  });
});

@Component({
  imports: [FormField, TextEditor],
  template: `
    @for (text of f.texts; track $index) {
      <mex-text-editor [formField]="text" />
    }
  `,
})
class ItemHost {
  readonly model = signal<{ texts: TextFormModel[] }>({
    texts: [{ value: "Hello", language: null }],
  });
  readonly f = form(this.model);
}

describe("TextEditor as an item of an array", () => {
  // Items that are objects are identified by a tracking symbol. The editor writes a new object
  // when a language is selected, and has to carry the symbol over. Otherwise the item becomes a
  // new field and loses its state, e.g. that it was touched.
  it("keeps its field, and therefore its state, when a language is selected", async () => {
    await TestBed.configureTestingModule({
      imports: [
        ItemHost,
        TranslocoTestingModule.forRoot({
          langs: { en: {} },
          translocoConfig: { availableLangs: ["en"], defaultLang: "en" },
        }),
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(ItemHost);
    await fixture.whenStable();
    const host = fixture.componentInstance;

    fixture.nativeElement.querySelector("input").dispatchEvent(new Event("blur"));
    await fixture.whenStable();
    expect(host.f.texts[0]().touched()).toBe(true);

    const lang = Object.values(TextLanguageSchema.def.entries)[0];
    fixture.debugElement
      .query(By.directive(TextLanguageMenu))
      .componentInstance.languageSelected.emit(lang);
    await fixture.whenStable();

    expect(host.model().texts).toMatchObject([{ value: "Hello", language: lang }]);
    expect(host.f.texts[0]().touched()).toBe(true);
  });
});
