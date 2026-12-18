import { DestroyRef, Directive, effect, inject, model, output } from "@angular/core";
import type { Field, FormField } from "@angular/forms/signals";
import { FORM_FIELD } from "@angular/forms/signals";
import { MatFormFieldControl } from "@angular/material/form-field";
import { MatInput } from "@angular/material/input";
import type { Observable } from "rxjs";
import { merge, Subject } from "rxjs";

@Directive({
  selector: "input[mexNullableInput][type=text], input[mexNullableInput]:not([type])",
  exportAs: "mexNullableInput",
  hostDirectives: [
    {
      directive: MatInput,
      inputs: [
        "id",
        "name",
        "placeholder",
        "required",
        "disabled",
        "readonly",
        "errorStateMatcher",
        "aria-describedby",
        "disabledInteractive",
      ],
    },
  ],
  providers: [{ provide: MatFormFieldControl, useExisting: NullableInput }],
  host: {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    "[value]": 'value() ?? ""',
    // eslint-disable-next-line @typescript-eslint/naming-convention
    "(input)": "onInput($event)",
    // eslint-disable-next-line @typescript-eslint/naming-convention
    "(blur)": "touch.emit()",
  },
})
/**
 * Directive to enable inputs to emit null when the input value is empty and vice versa.
 */
export class NullableInput implements MatFormFieldControl<string | null> {
  private readonly matInput = inject(MatInput, { self: true });
  private readonly formField = inject<FormField<string | null>>(FORM_FIELD, {
    optional: true,
    self: true,
  });
  private readonly valueChanged = new Subject<void>();

  readonly value = model<string | null>(null);
  readonly touch = output<void>();

  /** Änderungen von MatInput (Fokus, Fehlerzustand, ...) plus Änderungen des Werts. */
  readonly stateChanges: Observable<void> = merge(this.matInput.stateChanges, this.valueChanged);

  constructor() {
    effect(() => {
      this.value();
      this.valueChanged.next();
    });
    inject(DestroyRef).onDestroy(() => this.valueChanged.complete());
  }

  protected onInput(event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    this.value.set(text === "" ? null : text);
  }

  get id(): string {
    return this.matInput.id;
  }

  get ngField(): Field<string | null> | null {
    return this.formField?.field() ?? null;
  }

  get ngControl() {
    return this.matInput.ngControl;
  }

  get focused(): boolean {
    return this.matInput.focused;
  }

  get empty(): boolean {
    return (this.value() ?? "") === "" && !this.matInput.autofilled;
  }

  get shouldLabelFloat(): boolean {
    return (this.focused && !this.disabled) || !this.empty;
  }

  get required(): boolean {
    return this.matInput.required;
  }

  get disabled(): boolean {
    return this.matInput.disabled;
  }

  get errorState(): boolean {
    return this.matInput.errorState;
  }

  get controlType(): string {
    return this.matInput.controlType;
  }

  get autofilled(): boolean {
    return this.matInput.autofilled;
  }

  get userAriaDescribedBy(): string | undefined {
    return this.matInput.userAriaDescribedBy;
  }

  get describedByIds(): string[] {
    return this.matInput.describedByIds;
  }

  setDescribedByIds(ids: string[]): void {
    this.matInput.setDescribedByIds(ids);
  }

  onContainerClick(_event: MouseEvent): void {
    this.matInput.onContainerClick();
  }

  focus(options?: FocusOptions): void {
    this.matInput.focus(options);
  }
}
