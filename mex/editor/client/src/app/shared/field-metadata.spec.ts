import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import type { FieldTree } from "@angular/forms/signals";
import { form } from "@angular/forms/signals";
import z from "zod";

import { addObjectMetadata, FieldMetadataPipe, readFieldMetadata } from "./field-metadata";

function fakeField(metadataValue?: string) {
  return (() => ({
    hasMetadata: () => metadataValue !== undefined,
    metadata: () => () => metadataValue,
  })) as unknown as FieldTree<unknown>;
}

describe("readFieldMetadata", () => {
  it("returns the metadata value if present", () => {
    expect(readFieldMetadata(fakeField("fields.name"), "labelKey")).toBe("fields.name");
  });

  it("returns undefined if the field has no such metadata", () => {
    expect(readFieldMetadata(fakeField(), "labelKey")).toBeUndefined();
  });
});

describe("FieldMetadataPipe", () => {
  it("reads the metadata from the given field", () => {
    expect(new FieldMetadataPipe().transform(fakeField("fields.name"), "labelKey")).toBe(
      "fields.name",
    );
  });
});

describe("addObjectMetadata", () => {
  const schema = z.object({ name: z.string() }).meta({ title: "resource" });

  function createForm() {
    return TestBed.runInInjectionContext(() =>
      form(signal({ name: "" }), (path) => addObjectMetadata(path, schema)),
    );
  }

  it("sets the label key from the schema title and property name", () => {
    expect(readFieldMetadata(createForm().name, "labelKey")).toBe("resource.name");
  });

  it("sets the description key", () => {
    expect(readFieldMetadata(createForm().name, "descriptionKey")).toBe(
      "resource.name.description",
    );
  });
});
