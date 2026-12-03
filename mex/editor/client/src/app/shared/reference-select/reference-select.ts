import { httpResource } from "@angular/common/http";
import {
  Component,
  computed,
  debounced,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { toObservable, toSignal } from "@angular/core/rxjs-interop";
import type { ValidationError } from "@angular/forms/signals";
import { FormField, type FormValueControl } from "@angular/forms/signals";
import { MatAutocompleteTrigger } from "@angular/material/autocomplete";
import { MatAutocomplete } from "@angular/material/autocomplete";
import { MatCheckbox } from "@angular/material/checkbox";
import { MatDialog } from "@angular/material/dialog";
import { MatFormField, MatPrefix } from "@angular/material/form-field";
import { MatIcon } from "@angular/material/icon";
import { MatInput } from "@angular/material/input";
import { MatLabel, MatOptgroup, MatOption } from "@angular/material/select";
import {
  translateObjectSignal,
  TranslocoDirective,
  TranslocoPipe,
  TranslocoService,
} from "@jsverse/transloco";
import { translateSignal } from "@jsverse/transloco";
import { combineLatest, map, switchMap } from "rxjs";

import { FormFieldProxyErrorStateMatcher } from "../form-field-proxy-error-state-matcher";
import type { PreviewItem } from "../models";
import type { CreateItem } from "../models/create-item";
import { isCreateItem } from "../models/create-item";
import type { PaginatedItemsContainer } from "../models/paginated-items-container";
import type { ReferenceType } from "../models/zod-reference";
import { ToLabelPipe } from "../to-label-pipe";
import { TypeToIconNamePipe } from "../type-to-icon-name-pipe";
import type {
  CreateItemDialogData,
  CreateItemDialogResult,
} from "./create-item-dialog/create-item-dialog";
import { CreateItemDialog } from "./create-item-dialog/create-item-dialog";

@Component({
  selector: "mex-reference-select",
  imports: [
    MatAutocomplete,
    MatAutocompleteTrigger,
    MatCheckbox,
    MatFormField,
    MatIcon,
    MatInput,
    MatLabel,
    MatOptgroup,
    MatOption,
    MatPrefix,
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
> implements FormValueControl<T[]> {
  protected readonly transloco = inject(TranslocoService);
  private readonly labelPipe = new ToLabelPipe();
  private readonly dialog = inject(MatDialog);
  protected readonly formField = inject(FormField);

  inputControl = viewChild("input", {
    read: MatInput,
  });

  readonly validEntityTypes = input<ReferenceType[]>([
    "Person",
    "ContactPoint",
    "OrganizationalUnit",
    "Organization",
  ]);
  readonly value = model<T[]>([]);
  isCreationEnabled = input(false);
  readonly touch = output<void>();

  invalid = input(false);
  errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  disabled = input<boolean>(false);
  readonly = input<boolean>(false);
  touched = input<boolean>(false);
  protected readonly isInputFocused = signal(false);

  protected readonly searchQuery = signal("");
  protected readonly searchEntityTypes = linkedSignal<ReferenceType[], ReferenceType[]>({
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
    const val = this.value();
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

  protected readonly customErrorMatcher = new FormFieldProxyErrorStateMatcher(
    this.formField.field,
    true,
  );

  constructor() {
    effect(() => {
      const field = this.formField?.field();
      const control = this.inputControl();

      if (!control || !field) return;

      // since inner implmenetation doesnt use formfield we have to sync errorState.
      // we have to trigger state change manualle because this component uses new
      // changeDetection default onPush, therefore child doesnt get any updates unless we tell.
      const result = this.customErrorMatcher.isInErrorState();
      control.errorState = result;
      control.stateChanges.next();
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

  protected toggleSearchEntityType(entityType: ReferenceType) {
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

  areEqual = (a: ReferenceType[], b: ReferenceType[]) =>
    a.length === b.length && a.every((value) => b.includes(value));

  protected removeValue(item: T) {
    const update = isCreateItem(item)
      ? this.value().filter((x) => x !== item)
      : this.value().filter((x) => (isCreateItem(x) ? true : x.identifier !== item.identifier));
    this.value.set(update);
  }

  protected addValue(item: T) {
    if (item) {
      const update = this.uniqueById([...this.value(), item]);
      this.value.set(update);
      this.searchQuery.set("");
    }
  }
}
