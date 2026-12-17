import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";

import { FormValueControlTestPage } from "./form-value-control-test-page";

/** Signal Forms attaches tracking symbols to objects, JSON drops them. */
const plain = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

// eslint-disable-next-line max-lines-per-function
describe("FormValueControlTestPage array section", () => {
  let page: FormValueControlTestPage;
  let fixture: ComponentFixture<FormValueControlTestPage>;
  let errors: string[];

  const settle = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const arrayEditor = (): HTMLElement =>
    (fixture.nativeElement as HTMLElement).querySelector("mex-zod-array-field-editor")!;
  const addItem = async (): Promise<void> => {
    arrayEditor().querySelector<HTMLButtonElement>(".array-field > button")!.click();
    await settle();
  };
  const textInput = (index = 0): HTMLInputElement =>
    arrayEditor().querySelectorAll<HTMLInputElement>("mex-text-editor input")[index];
  const type = async (input: () => HTMLInputElement, text: string): Promise<unknown[]> => {
    const models: unknown[] = [];
    let typed = "";
    for (const char of text) {
      typed += char;
      const element = input();
      element.value = typed;
      element.dispatchEvent(new Event("input", { bubbles: true }));
      await settle();
      models.push(plain(page.arrayModel()));
    }
    return models;
  };

  beforeEach(async () => {
    errors = [];
    const original = console.error;
    console.error = (...args: unknown[]) => {
      errors.push(args.map(String).join(" "));
      original(...args);
    };
    await TestBed.configureTestingModule({
      imports: [FormValueControlTestPage],
    }).compileComponents();
    fixture = TestBed.createComponent(FormValueControlTestPage);
    page = fixture.componentInstance;
    await settle();
  });

  const select = async (index: number) => {
    // like picking the option in the select: only the schema changes
    page.arraySchema.set(page.arrayOptions[index].value as never);
    await settle();
  };

  it("String Array: every character lands in the model", async () => {
    await select(0);
    await addItem();
    const models = await type(
      () => arrayEditor().querySelector<HTMLInputElement>("mex-string-editor input")!,
      "abc",
    );
    expect(models).toEqual([["a"], ["ab"], ["abc"]]);
  });

  it("Text Array: every character lands in the model, array stays valid", async () => {
    await select(1);
    await addItem();
    const models = await type(textInput, "abc");
    expect(models).toEqual([
      [{ value: "a", language: null }],
      [{ value: "ab", language: null }],
      [{ value: "abc", language: null }],
    ]);
    expect(page.arrayForm().valid()).toBe(true);
  });

  it("Text | null Array: the first character is not lost when null becomes an object", async () => {
    await select(2);
    await addItem();
    expect(plain(page.arrayModel())).toEqual([null]);
    const models = await type(textInput, "abc");
    expect(models).toEqual([
      [{ value: "a", language: null }],
      [{ value: "ab", language: null }],
      [{ value: "abc", language: null }],
    ]);
    expect(page.arrayForm().valid()).toBe(true);
    expect(errors.filter((e) => e.includes("NG0"))).toEqual([]);
  });

  it("Text | null Array: clearing the text and typing again keeps the model in sync", async () => {
    await select(2);
    await addItem();
    await type(textInput, "ab");
    textInput().value = "";
    textInput().dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    expect(plain(page.arrayModel())).toEqual([null]);
    const models = await type(textInput, "xy");
    expect(models).toEqual([[{ value: "x", language: null }], [{ value: "xy", language: null }]]);
    expect(errors.filter((e) => e.includes("NG0"))).toEqual([]);
  });

  it("Text | null Array: two items are independent", async () => {
    await select(2);
    await addItem();
    await addItem();
    await type(() => textInput(1), "b");
    await type(() => textInput(0), "a");
    expect(plain(page.arrayModel())).toEqual([
      { value: "a", language: null },
      { value: "b", language: null },
    ]);
    expect(errors.filter((e) => e.includes("NG0"))).toEqual([]);
  });

  it("nullable Text | null Array: null -> [null] -> text -> removed -> null", async () => {
    page.allowNullableArray.set(true);
    await select(2);
    expect(page.arrayModel()).toBeNull();
    await addItem();
    expect(plain(page.arrayModel())).toEqual([null]);
    const models = await type(textInput, "ab");
    expect(models).toEqual([[{ value: "a", language: null }], [{ value: "ab", language: null }]]);
    arrayEditor().querySelector<HTMLButtonElement>(".actions button")!.click();
    await settle();
    expect(page.arrayModel()).toBeNull();
    expect(errors.filter((e) => e.includes("NG0"))).toEqual([]);
  });

  describe("root level controls: first character after null -> object", () => {
    const typeInto = async (
      selector: string,
      text: string,
      read: () => unknown,
    ): Promise<unknown[]> => {
      const root = fixture.nativeElement as HTMLElement;
      const models: unknown[] = [];
      let typed = "";
      for (const char of text) {
        typed += char;
        const input = root.querySelector<HTMLInputElement>(selector)!;
        input.value = typed;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        await settle();
        models.push(plain(read()));
      }
      return models;
    };

    it("Text (nullable)", async () => {
      page.allowNullableText.set(true);
      await settle();
      const models = await typeInto("mex-text-editor input", "abc", () => page.textModel());
      expect(models).toEqual([
        { value: "a", language: null },
        { value: "ab", language: null },
        { value: "abc", language: null },
      ]);
    });

    it("Link (nullable)", async () => {
      page.allowNullableLink.set(true);
      await settle();
      const models = await typeInto("mex-link-editor input", "abc", () => page.linkModel());
      expect(models.map((m) => (m as { url: string }).url)).toEqual(["a", "ab", "abc"]);
    });

    it("Objekt with TextFormModelSchema (nullable)", async () => {
      page.objectSchema.set(page.objectOptions[2].value as never);
      page.allowNullableObject.set(true);
      await settle();
      const models = await typeInto("mex-zod-object-field-editor input", "abc", () =>
        page.objectModel(),
      );
      expect(models.map((m) => (m as { value: string }).value)).toEqual(["a", "ab", "abc"]);
    });

    it("AnySchema with TextFormModelSchema (nullable)", async () => {
      page.anySchemaSchema.set(page.anySchemaOptions[4].value as never);
      page.allowNullableAnySchemaObject.set(true);
      await settle();
      const models = await typeInto("mex-zod-field-editor mex-text-editor input", "abc", () =>
        page.anySchemaModel(),
      );
      expect(models.map((m) => (m as { value: string }).value)).toEqual(["a", "ab", "abc"]);
    });
  });
});
