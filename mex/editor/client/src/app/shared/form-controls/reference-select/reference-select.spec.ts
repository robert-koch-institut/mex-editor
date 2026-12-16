import { HttpTestingController } from "@angular/common/http/testing";
import { Component, input, signal, viewChild } from "@angular/core";
import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";
import { form, FormField, required } from "@angular/forms/signals";
import { MatDialog } from "@angular/material/dialog";
import { MatInput } from "@angular/material/input";
import { TranslocoService } from "@jsverse/transloco";
import { of } from "rxjs";

import type { PreviewItem } from "../../models";
import type { CreateItem } from "../../models/create-item";
import { CreateItemDialog } from "./create-item-dialog/create-item-dialog";
import type { ReferenceSelectTypes } from "./reference-select";
import { ReferenceSelect } from "./reference-select";

@Component({
  imports: [FormField, ReferenceSelect],
  template: `
    <mex-reference-select
      [formField]="f.value"
      [nullable]="nullable()"
      [validEntityTypes]="validEntityTypes()"
      [isCreationEnabled]="isCreationEnabled()"
    />
  `,
})
class ReferenceSelectHost {
  readonly nullable = input(true);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly model = signal<{ value: any[] | null }>({ value: null });
  readonly f = form(this.model, (path) => required(path.value));
  readonly editor = viewChild.required(ReferenceSelect<PreviewItem | CreateItem, boolean>);

  readonly validEntityTypes = signal([
    "Person",
    "ContactPoint",
    "OrganizationalUnit",
    "Organization",
  ] as ReferenceSelectTypes[]);

  readonly isCreationEnabled = signal(false);
}

// eslint-disable-next-line max-lines-per-function
describe("ReferenceSelect", () => {
  let fixture: ComponentFixture<ReferenceSelectHost>;
  let component: ReferenceSelect<PreviewItem | CreateItem, boolean>;
  let httpMock: HttpTestingController;
  let dialogOpenSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    vi.useFakeTimers();
    dialogOpenSpy = vi.fn();

    await TestBed.configureTestingModule({
      imports: [ReferenceSelectHost],
      providers: [{ provide: MatDialog, useValue: { open: dialogOpenSpy } }],
    }).compileComponents();

    vi.spyOn(TestBed.inject(TranslocoService), "getDefaultLang").mockReturnValue("de");
    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ReferenceSelectHost);
    fixture.detectChanges();
    component = fixture.componentInstance.editor();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("does not issue a search request while the query is empty", async () => {
    await vi.advanceTimersByTimeAsync(250);
    httpMock.expectNone(() => true);
  });

  it("searches with the debounced query and the (default) entity types", async () => {
    component["searchQuery"].set("jane");
    await vi.advanceTimersByTimeAsync(250);
    fixture.detectChanges();

    const req = httpMock.expectOne(
      (r) => r.url === "api/v0/backend/preview-item" && r.params.get("q") === "jane",
    );
    expect(req.request.params.getAll("entityType")).toEqual([
      "MergedPerson",
      "MergedContactPoint",
      "MergedOrganizationalUnit",
      "MergedOrganization",
    ]);
    req.flush({ items: [], total: 0 });
  });

  it("restricts the search entity types to validEntityTypes when given", async () => {
    fixture.componentInstance.validEntityTypes.set(["Person"]);
    component["searchQuery"].set("jane");
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(250);
    fixture.detectChanges();

    const req = httpMock.expectOne((r) => r.url === "api/v0/backend/preview-item");
    expect(req.request.params.getAll("entityType")).toEqual(["MergedPerson"]);
    req.flush({ items: [], total: 0 });
  });

  // eslint-disable-next-line max-lines-per-function
  describe("addValue / removeValue", () => {
    it("adds an item to value", () => {
      const person = {
        $type: "PreviewPerson" as const,
        identifier: "person-1",
        fullName: ["Jane Doe"],
      };
      component["addValue"](person);
      expect(component.value()).toEqual([person]);
    });

    it("deduplicates by identifier when the same saved item is added twice", () => {
      const person = {
        $type: "PreviewPerson" as const,
        identifier: "person-1",
        fullName: ["Jane Doe"],
      };
      component["addValue"](person);
      component["addValue"](person);
      expect(component.value()).toEqual([person]);
    });

    it("does NOT deduplicate unsaved CreateItem drafts with identical content but different references", () => {
      const draftA = {
        $type: "CreatePerson" as const,
        givenName: "Jane",
        familyName: "Doe",
      };

      const draftB = {
        $type: "CreatePerson" as const,
        givenName: "Jane",
        familyName: "Doe",
      };

      component["addValue"](draftA);
      component["addValue"](draftB);

      expect(component.value()?.length).toBe(2);
    });

    it("removes a saved item by identifier", () => {
      const person = {
        $type: "PreviewPerson" as const,
        identifier: "person-1",
        fullName: ["Jane Doe"],
      };
      component["addValue"](person);
      component["removeValue"](person);
      expect(component.value()).toBeNull();
    });

    it("removes an unsaved draft only by exact reference", () => {
      const draftA = {
        $type: "CreatePerson" as const,
        givenName: "Jane",
        familyName: "Doe",
      };

      const draftB = {
        $type: "CreatePerson" as const,
        givenName: "Jane",
        familyName: "Doe",
      };

      component["addValue"](draftA);
      component["addValue"](draftB);

      component["removeValue"](draftA);

      expect(component.value()).toEqual([draftB]);
    });

    it("sets value to null when removing the last item and nullable is true", () => {
      const person = {
        $type: "PreviewPerson" as const,
        identifier: "person-1",
        fullName: ["Jane Doe"],
      };

      component["addValue"](person);
      component["removeValue"](person);

      expect(component.value()).toBeNull();
      expect(fixture.componentInstance.model().value).toBeNull();
    });

    it("keeps an empty array when removing the last item and nullable is false", () => {
      fixture.componentRef.setInput("nullable", false);
      fixture.detectChanges();

      const person = {
        $type: "PreviewPerson" as const,
        identifier: "person-1",
        fullName: ["Jane Doe"],
      };

      component["addValue"](person);
      component["removeValue"](person);

      expect(component.value()).toEqual([]);
      expect(fixture.componentInstance.model().value).toEqual([]);
    });

    it("keeps the remaining items when nullable is true and not all items are removed", () => {
      const person1 = {
        $type: "PreviewPerson" as const,
        identifier: "person-1",
        fullName: ["Jane Doe"],
      };

      const person2 = {
        $type: "PreviewPerson" as const,
        identifier: "person-2",
        fullName: ["John Doe"],
      };

      component["addValue"](person1);
      component["addValue"](person2);
      component["removeValue"](person1);

      expect(component.value()).toEqual([person2]);
    });
  });

  describe("create-item dialog integration", () => {
    it("opens the dialog with the current search query and allowed types", () => {
      fixture.componentInstance.validEntityTypes.set(["Person"]);
      fixture.componentInstance.isCreationEnabled.set(true);

      component["searchQuery"].set("jane");
      fixture.detectChanges();

      dialogOpenSpy.mockReturnValue({ afterClosed: () => of(null) });

      component["showCreateDialog"]();

      expect(dialogOpenSpy).toHaveBeenCalledWith(
        CreateItemDialog,
        expect.objectContaining({
          data: { inputText: "jane", allowedTypes: ["Person"] },
        }),
      );
    });

    it("adds the dialog's result to value when confirmed", () => {
      const created = {
        $type: "CreatePerson",
        givenName: "Jane",
        familyName: "Doe",
      };
      dialogOpenSpy.mockReturnValue({ afterClosed: () => of(created) });

      component["showCreateDialog"]();

      expect(component.value()).toEqual([created]);
    });

    it("adds nothing when the dialog is cancelled (closed with no result)", () => {
      dialogOpenSpy.mockReturnValue({ afterClosed: () => of(null) });

      component["showCreateDialog"]();

      expect(component.value()).toBeNull();
    });
  });

  it("toggles an entity type in and out of the active search filter", () => {
    fixture.componentInstance.validEntityTypes.set(["Person", "ContactPoint"]);
    fixture.detectChanges();

    component["toggleSearchEntityType"]("Person");
    const searchTypes = component["searchEntityTypes"]();
    expect(searchTypes).toEqual(expect.arrayContaining(["Person"]));
    expect(searchTypes).toEqual(expect.not.arrayContaining(["ContactPoint"]));

    component["toggleSearchEntityType"]("Person");
    expect(component["searchEntityTypes"]()).toEqual(expect.not.arrayContaining(["Person"]));
    expect(searchTypes).toEqual(expect.not.arrayContaining(["ContactPoint"]));
  });

  it("sets the inner MatInput error state when the Signal Form field is invalid and touched", () => {
    fixture.componentInstance.f.value().markAsTouched();
    fixture.detectChanges();

    const inputControl = component["inputControl"]();

    expect(inputControl).toBeInstanceOf(MatInput);
    expect(inputControl?.errorState).toBe(true);
  });

  it("does not set the inner MatInput error state when the Signal Form field is invalid but untouched", () => {
    const inputControl = component["inputControl"]();

    expect(inputControl).toBeInstanceOf(MatInput);
    expect(inputControl?.errorState).toBe(false);
  });
});
