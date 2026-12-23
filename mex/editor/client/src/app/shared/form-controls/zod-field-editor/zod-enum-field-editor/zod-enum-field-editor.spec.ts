// zod-enum-field-editor.spec.ts
import { TestbedHarnessEnvironment } from "@angular/cdk/testing/testbed";
import { Component, provideZonelessChangeDetection, signal } from "@angular/core";
import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";
import { form, FormField } from "@angular/forms/signals";
import { MatSelect } from "@angular/material/select";
import { MatSelectHarness } from "@angular/material/select/testing";
import { By } from "@angular/platform-browser";
import type { TranslocoLoader } from "@jsverse/transloco";
import { provideTransloco, TranslocoService } from "@jsverse/transloco";
import { of } from "rxjs";
import { beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";

import { OptionLookups } from "../../../../core/api/option-lookups.service";
import { ZodEnumFieldEditor } from "./zod-enum-field-editor";

class TestLoader implements TranslocoLoader {
  getTranslation() {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    return of({ "select.none-option": "Keine Auswahl", "select.placeholder": "Auswählen" });
  }
}

// eslint-disable-next-line @typescript-eslint/naming-convention
const TestSchema = z.enum(["a", "b", "c"]);

@Component({
  imports: [FormField, ZodEnumFieldEditor],
  template: `
    <mex-zod-enum-field-editor
      [formField]="f.value"
      [schema]="schema()"
      [nullable]="nullable()"
      [multiple]="multiple()"
    />
  `,
})
class TestHost {
  readonly schema = signal<z.ZodEnum>(TestSchema);
  readonly nullable = signal(false);
  readonly multiple = signal(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly model = signal<{ value: any }>({ value: "b" });
  readonly f = form(this.model);
}

// eslint-disable-next-line max-lines-per-function
describe("ZodEnumFieldEditor", () => {
  let fixture: ComponentFixture<TestHost>;
  let host: TestHost;

  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
  };
  const getSelect = () => TestbedHarnessEnvironment.loader(fixture).getHarness(MatSelectHarness);
  const getEditor = () =>
    fixture.debugElement.query(By.directive(ZodEnumFieldEditor))
      .componentInstance as ZodEnumFieldEditor<typeof TestSchema>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        // Das Mapping greift nur auf Properties zu, die hier nicht benötigt werden
        { provide: OptionLookups, useValue: {} },
        provideTransloco({
          config: { availableLangs: ["de"], defaultLang: "de" },
          loader: TestLoader,
        }),
      ],
    });

    const transloco = TestBed.inject(TranslocoService);
    transloco.setActiveLang("de");

    fixture = TestBed.createComponent(TestHost);
    host = fixture.componentInstance;
    await settle();
  });

  describe("Values", () => {
    it("shows enum values and current value", async () => {
      const select = await getSelect();
      expect(await select.getValueText()).toBe("b");

      await select.open();
      const labels = await Promise.all((await select.getOptions()).map((o) => o.getText()));
      expect(labels).toEqual(["a", "b", "c"]);
    });

    it("writes back value", async () => {
      const select = await getSelect();
      await select.clickOptions({ text: "c" });
      expect(host.model().value).toBe("c");
    });

    it("doesn't offer nullable-option when nullable disabled", async () => {
      const select = await getSelect();
      await select.open();
      const labels = await Promise.all((await select.getOptions()).map((o) => o.getText()));
      expect(labels).not.toContain("Keine Auswahl");
    });

    it("offers nullable-option and emits null when nullable enabled", async () => {
      host.nullable.set(true);
      await settle();

      const select = await getSelect();
      await select.open();
      const labels = await Promise.all((await select.getOptions()).map((o) => o.getText()));
      expect(labels[0]).toBe("Keine Auswahl");

      await select.clickOptions({ text: "Keine Auswahl" });
      expect(host.model().value).toBeNull();
    });

    it("replaces null to first entry when nullable is disabled", async () => {
      host.model.set({ value: null });
      await settle();
      expect(host.model().value).toBe("a");
    });

    it("replaces current value with array including current value when enable multiple", async () => {
      host.multiple.set(true);
      await settle();
      expect(host.model().value).toEqual(["b"]);
    });

    it("replaces array with first value of array when disable multiple", async () => {
      host.multiple.set(true);
      host.model.set({ value: ["c", "a"] });
      await settle();
      host.multiple.set(false);
      await settle();
      expect(host.model().value).toBe("c");
    });

    it("sets empty array when multiple enabled and null if nullable enabled", async () => {
      host.multiple.set(true);
      host.model.set({ value: null });
      await settle();
      expect(host.model().value).toEqual([]);

      host.nullable.set(true);
      host.model.set({ value: null });
      await settle();
      expect(host.model().value).toBeNull();
    });
  });

  describe("Schema change", () => {
    const changeSchema = async (...options: [string, ...string[]]) => {
      host.schema.set(z.enum(options));
      await settle();
    };

    it("replaces a value that is not an option of the new schema by its first option", async () => {
      await changeSchema("x", "y");
      expect(host.model().value).toBe("x");
    });

    it("keeps a value that is an option of the new schema", async () => {
      await changeSchema("z", "b", "a");
      expect(host.model().value).toBe("b");
    });

    it("replaces a value that is not an option of the new schema by null if nullable", async () => {
      host.nullable.set(true);
      await changeSchema("x", "y");
      expect(host.model().value).toBeNull();
    });

    it("empties a multiple value if one of its options is not offered anymore", async () => {
      host.multiple.set(true);
      host.model.set({ value: ["b", "c"] });
      await settle();

      await changeSchema("c", "x");
      expect(host.model().value).toEqual([]);
    });

    it("keeps a multiple value if all of its options are still offered", async () => {
      host.multiple.set(true);
      host.model.set({ value: ["b", "c"] });
      await settle();

      await changeSchema("c", "b", "x");
      expect(host.model().value).toEqual(["b", "c"]);
    });
  });

  describe("Fokus", () => {
    const getMatSelect = () =>
      fixture.debugElement.query(By.directive(MatSelect)).componentInstance as MatSelect;

    it("fokussiert das mat-select, wenn focus() aufgerufen wird", () => {
      const matSelectEl = fixture.nativeElement.querySelector("mat-select") as HTMLElement;
      expect(document.activeElement).not.toBe(matSelectEl);

      getEditor().focus();

      expect(document.activeElement).toBe(matSelectEl);
    });

    it("delegiert focus() samt Optionen an MatSelect", () => {
      const spy = vi.spyOn(getMatSelect(), "focus");
      const options: FocusOptions = { preventScroll: true };

      getEditor().focus(options);

      expect(spy).toHaveBeenCalledExactlyOnceWith(options);
    });

    it("fokussiert auch im multiple-Zweig das mat-select", async () => {
      host.multiple.set(true);
      await settle();

      const matSelectEl = fixture.nativeElement.querySelector("mat-select") as HTMLElement;
      getEditor().focus();

      expect(document.activeElement).toBe(matSelectEl);
    });

    it("fokussiert nach dem Wechsel multiple → single das neue mat-select", async () => {
      host.multiple.set(true);
      await settle();
      host.multiple.set(false);
      await settle();

      const matSelectEl = fixture.nativeElement.querySelector("mat-select") as HTMLElement;
      getEditor().focus();

      expect(document.activeElement).toBe(matSelectEl);
    });
  });
});
