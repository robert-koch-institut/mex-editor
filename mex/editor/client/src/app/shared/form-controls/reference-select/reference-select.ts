import { httpResource } from "@angular/common/http";
import {
  Component,
  computed,
  debounced,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from "@angular/core";
import { toObservable, toSignal } from "@angular/core/rxjs-interop";
import { FormsModule } from "@angular/forms";
import type { MatAutocompleteTrigger } from "@angular/material/autocomplete";
import { MatAutocompleteModule } from "@angular/material/autocomplete";
import { MatButtonModule } from "@angular/material/button";
import { MatCheckbox } from "@angular/material/checkbox";
import { MatChipsModule } from "@angular/material/chips";
import { ErrorStateMatcher } from "@angular/material/core";
import { MatDialog } from "@angular/material/dialog";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInput, MatInputModule } from "@angular/material/input";
import { MatLabel, MatOptgroup, MatOption } from "@angular/material/select";
import {
  translateObjectSignal,
  TranslocoDirective,
  TranslocoPipe,
  TranslocoService,
} from "@jsverse/transloco";
import { translateSignal } from "@jsverse/transloco";
import { combineLatest, map, switchMap } from "rxjs";

import type { PreviewItem } from "../../models";
import type { CreateItem } from "../../models/create-item";
import { isCreateItem } from "../../models/create-item";
import type { PaginatedItemsContainer } from "../../models/paginated-items-container";
import { ToLabelPipe } from "../../pipes/to-label-pipe";
import { TypeToIconNamePipe } from "../../pipes/type-to-icon-name-pipe";
import type { MaybeNull } from "../nullable-form-value-control";
import { NullableFormValueControl } from "../nullable-form-value-control";
import type {
  CreateItemDialogData,
  CreateItemDialogResult,
} from "./create-item-dialog/create-item-dialog";
import { CreateItemDialog } from "./create-item-dialog/create-item-dialog";

/**
 * Type for valid reference select types.
 */
export type ReferenceSelectTypes =
  "Person" | "ContactPoint" | "OrganizationalUnit" | "Organization" | "Location";

@Component({
  selector: "mex-reference-select",
  imports: [
    FormsModule,
    MatAutocompleteModule,
    MatButtonModule,
    MatCheckbox,
    MatChipsModule,
    MatFormFieldModule,
    MatIconModule,
    MatInput,
    MatInputModule,
    MatLabel,
    MatOptgroup,
    MatOption,
    ToLabelPipe,
    TranslocoDirective,
    TranslocoPipe,
    TypeToIconNamePipe,
  ],
  templateUrl: "./reference-select.html",
  styleUrl: "./reference-select.scss",
})
/**
 * Component to search and/or create a reference entity.
 */
export class ReferenceSelect<
  T extends PreviewItem | CreateItem = PreviewItem | CreateItem,
  TNullable extends boolean = false,
> extends NullableFormValueControl<T[], TNullable> {
  private readonly transloco = inject(TranslocoService);
  private readonly labelPipe = new ToLabelPipe();
  private readonly dialog = inject(MatDialog);

  readonly validEntityTypes = input<ReferenceSelectTypes[]>([
    "Person",
    "ContactPoint",
    "OrganizationalUnit",
    "Organization",
  ]);
  readonly isCreationEnabled = input(false);

  protected readonly inputControl = viewChild("input", {
    read: MatInput,
  });
  protected readonly isInputFocused = signal(false);

  protected readonly searchQuery = signal("");
  protected readonly searchEntityTypes = linkedSignal<
    ReferenceSelectTypes[],
    ReferenceSelectTypes[]
  >({
    source: this.validEntityTypes,
    computation: (validTypes, previous) => {
      const previousSelection = previous?.value ?? [];

      return previousSelection.filter((type) => validTypes.includes(type));
    },
  });

  protected readonly labelPlaceholderParam = computed(() => ({
    value: this.validEntityTypeLabels(),
  }));
  protected readonly labelPlaceholder = translateObjectSignal(
    "reference-select.placeholder.validTypes",
    this.labelPlaceholderParam,
  );
  protected readonly label = computed(() => {
    const isFocused = this.isInputFocused();
    const val = this.value() ?? [];
    const lang = this.transloco.activeLang();
    if (!isFocused && val.length > 0) {
      return val.map((x) => this.labelPipe.transform(x, lang)).join(", ");
    }
    return this.labelPlaceholder();
  });
  protected readonly emptyPlaceholderLabel = translateSignal("reference-select.placeholder.empty");

  protected readonly searchQueryDebounced = debounced(() => this.searchQuery(), 200);
  protected readonly searchResult = httpResource<PaginatedItemsContainer<PreviewItem>>(() => {
    const userEntityTypes = this.searchEntityTypes();
    const entityTypes =
      userEntityTypes.length === 0 ? [...this.validEntityTypes()] : userEntityTypes;

    const params = {
      q: this.searchQueryDebounced.value().trim(),
      entityType: entityTypes.map((x) => `Merged${x}`),
    };
    if (!params.q || params.entityType.length === 0) {
      return undefined;
    }

    return {
      url: "api/v0/backend/preview-item",
      params,
    };
  });

  protected readonly validEntityTypeLabels = toSignal(
    toObservable(this.validEntityTypes).pipe(
      switchMap((x) => combineLatest(x.map((item) => this.transloco.selectTranslate(item)))),
      map((x) => x.join(", ")),
    ),
  );

  protected defaultErrorStateMatcher = inject(ErrorStateMatcher);
  constructor() {
    super();
    effect(() => {
      const field = this.formField?.field();
      const control = this.inputControl();

      if (!control || !field) return;

      if (this.defaultErrorStateMatcher.isSignalErrorState) {
        const result = this.defaultErrorStateMatcher.isSignalErrorState(field);
        control.errorState = result;
      }
    });
  }

  focus(): void {
    this.inputControl()?.focus();
  }

  private uniqueById(items: T[]): T[] {
    return [
      ...new Map(items.map((item, i) => [isCreateItem(item) ? i : item.identifier, item])).values(),
    ];
  }

  protected displayFn(entity: PreviewItem | string | null): string {
    if (!entity) return "";
    if (typeof entity === "string") return entity;

    return entity.identifier;
  }

  protected showCreateDialog() {
    const dialogRef = this.dialog.open<
      CreateItemDialog,
      CreateItemDialogData,
      CreateItemDialogResult
    >(CreateItemDialog, {
      data: {
        inputText: this.searchQuery(),
        allowedTypes: this.validEntityTypes() as CreateItemDialogData["allowedTypes"],
      },
      autoFocus: ".focus-me",
      restoreFocus: true,
    });
    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.addValue(result as T);
      }
    });
  }

  protected openPanelDelayed(trigger: MatAutocompleteTrigger) {
    setTimeout(() => trigger.openPanel(), 10);
  }

  protected toggleSearchEntityType(entityType: ReferenceSelectTypes) {
    const values = this.searchEntityTypes();
    const isToggled = values.length > 0 && values.includes(entityType);
    if (!isToggled && !this.validEntityTypes().includes(entityType)) {
      // if an invalid item will become toggled -> dont add/update
      return;
    }
    const update = isToggled ? values.filter((x) => x !== entityType) : [...values, entityType];
    if (this.areEqual(update, this.validEntityTypes())) {
      this.searchEntityTypes.set([]);
    } else {
      this.searchEntityTypes.set(update);
    }
  }

  areEqual = (a: ReferenceSelectTypes[], b: ReferenceSelectTypes[]) =>
    a.length === b.length && a.every((value) => b.includes(value));

  protected removeValue(item: T) {
    const arrayValue = this.value();
    if (arrayValue) {
      const filterArray = isCreateItem(item)
        ? arrayValue.filter((x) => x !== item)
        : arrayValue.filter((x) => (isCreateItem(x) ? true : x.identifier !== item.identifier));
      const update = filterArray.length === 0 && this.nullable() ? null : filterArray;
      this.value.set(update as MaybeNull<T[], TNullable>);
    }
  }

  protected addValue(item: T) {
    if (item) {
      const update = this.uniqueById([...(this.value() ?? []), item]);
      this.value.set(update);
      this.searchQuery.set("");
    }
  }
}
