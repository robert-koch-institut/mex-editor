import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { form, FormField } from "@angular/forms/signals";
import { By } from "@angular/platform-browser";
import { beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";

import { ZodObjectEditor } from "./zod-object-editor";

// eslint-disable-next-line @typescript-eslint/naming-convention
const Schema = z.object({
  name: z.string(),
  age: z.number(),
  address: z.object({ city: z.string() }),
});
type Model = z.infer<typeof Schema>;

@Component({
  imports: [FormField, ZodObjectEditor],
  template: `<mex-zod-object-editor [formField]="field" [schema]="schema" />`,
})
class Host {
  readonly schema = Schema;
  readonly model = signal<Model>({ name: "Ada", age: 36, address: { city: "Berlin" } });
  readonly field = form(this.model);
}

describe("ZodObjectEditor", () => {
  let host: Host;
  let editor: ZodObjectEditor<typeof Schema>;

  beforeEach(() => {
    // Only the `entries` logic is under test; the child components of the template are not needed.
    TestBed.overrideComponent(ZodObjectEditor, { set: { template: "", imports: [] } });
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    host = fixture.componentInstance;
    editor = fixture.debugElement.query(By.directive(ZodObjectEditor)).componentInstance;
  });

  it("creates one entry per key of the schema shape, in shape order", () => {
    expect(editor.entries().map((e) => e.key)).toEqual(["name", "age", "address"]);
  });

  it("passes the matching child schema to each entry", () => {
    for (const entry of editor.entries()) {
      expect(entry.schema).toBe(Schema.shape[entry.key as keyof Model]);
    }
  });

  it("binds each entry to the corresponding child field of the form", () => {
    const values = Object.fromEntries(editor.entries().map((e) => [e.key, e.field().value()]));
    expect(values).toEqual(host.model());
  });

  it("writes changes made through an entry field back to the model", () => {
    const name = editor.entries().find((e) => e.key === "name")!;
    (name.field().value as unknown as { set(v: string): void }).set("Grace");
    expect(host.model().name).toBe("Grace");
  });

  it("exposes nested object fields so that they can be edited recursively", () => {
    const address = editor.entries().find((e) => e.key === "address")!;
    expect(address.field().value()).toEqual({ city: "Berlin" });
  });
});
