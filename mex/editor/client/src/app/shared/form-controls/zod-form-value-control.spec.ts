import { Component, signal, viewChild } from "@angular/core";
import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";
import { form, FormField } from "@angular/forms/signals";
import { beforeEach, describe, expect, it } from "vitest";
import z from "zod";

import { ZodFormValueControl } from "./zod-form-value-control";

@Component({ selector: "mex-test-zod-control", template: "" })
class TestControl<TNullable extends boolean = false> extends ZodFormValueControl<
  z.ZodType,
  TNullable,
  unknown
> {
  schemaChanges = 0;

  protected override onSchemaChange(): void {
    this.schemaChanges++;
  }

  focus(): void {
    // nothing to focus
  }
}

@Component({
  imports: [FormField, TestControl],
  template: `
    <mex-test-zod-control [formField]="f" [nullable]="nullable()" [schema]="schema()" />
  `,
})
class TestHost {
  readonly schema = signal<z.ZodType>(z.string());
  readonly nullable = signal(false);
  readonly model = signal<unknown>("abc");
  readonly f = form(this.model);
  readonly control = viewChild.required(TestControl);
}

describe("ZodFormValueControl", () => {
  let fixture: ComponentFixture<TestHost>;
  let host: TestHost;

  const settle = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const changeSchema = async (schema: z.ZodType): Promise<void> => {
    host.schema.set(schema);
    await settle();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [TestHost] }).compileComponents();
    fixture = TestBed.createComponent(TestHost);
    host = fixture.componentInstance;
    await settle();
  });

  it("leaves the initial value alone, even if it does not fit the schema", async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({ imports: [TestHost] }).compileComponents();
    fixture = TestBed.createComponent(TestHost);
    host = fixture.componentInstance;
    host.schema.set(z.number());
    await settle();

    expect(host.model()).toBe("abc");
    expect(host.control().schemaChanges).toBe(0);
  });

  it("keeps a value that still fits the new schema", async () => {
    await changeSchema(z.string().min(5));
    expect(host.model()).toBe("abc");
  });

  it("emits the empty value of the new schema if the value does not fit", async () => {
    await changeSchema(z.array(z.string()));
    expect(host.model()).toEqual([]);

    await changeSchema(z.object({ a: z.string() }));
    expect(host.model()).toEqual({ a: "" });
  });

  it("emits null for a nullable control", async () => {
    host.nullable.set(true);
    await settle();
    await changeSchema(z.array(z.string()));
    expect(host.model()).toBeNull();
  });

  it("keeps null for a nullable control", async () => {
    host.nullable.set(true);
    host.model.set(null);
    await settle();
    await changeSchema(z.array(z.string()));
    expect(host.model()).toBeNull();
  });

  it("keeps null if the new schema is nullable", async () => {
    host.model.set(null);
    await settle();
    await changeSchema(z.array(z.string()).nullable());
    expect(host.model()).toBeNull();
  });

  it("replaces null in a non-nullable control", async () => {
    host.model.set(null);
    await settle();
    await changeSchema(z.array(z.string()));
    expect(host.model()).toEqual([]);
  });

  it("calls onSchemaChange on every change but not initially", async () => {
    expect(host.control().schemaChanges).toBe(0);
    await changeSchema(z.number());
    await changeSchema(z.string());
    expect(host.control().schemaChanges).toBe(2);
  });
});
