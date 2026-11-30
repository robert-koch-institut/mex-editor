import { Directive, ElementRef, inject } from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import { NG_VALUE_ACCESSOR } from "@angular/forms";

@Directive({
  selector: "input[mexNullableString]",
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: NullableStringAccessor, multi: true }],
  // eslint-disable-next-line @typescript-eslint/naming-convention
  host: { "(input)": "onInput($any($event.target).value)", "(blur)": "onTouched()" },
})
/**
 * Maps an empty `<input>` to `null` (and `null` / `undefined` to an empty input) for fields of the
 * type `string | null | undefined`. Use it on the native input, so it can stay a plain
 * `<input matInput>` inside `<mat-form-field>`.
 */
export class NullableStringAccessor implements ControlValueAccessor {
  private readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private onChange: (value: string | null) => void = () => {
    // eslint-disable-next-line local/no-commented-out-code
    /* empty */
  };
  protected onTouched: () => void = () => {
    // eslint-disable-next-line local/no-commented-out-code
    /* empty */
  };

  writeValue(value: string | null | undefined): void {
    this.element.nativeElement.value = value ?? "";
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.element.nativeElement.disabled = disabled;
  }

  protected onInput(value: string): void {
    this.onChange(value === "" ? null : value);
  }
}

@Directive({
  selector: "input[mexNullableNumber]",
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: NullableNumberAccessor, multi: true }],
  // eslint-disable-next-line @typescript-eslint/naming-convention
  host: { "(input)": "onInput($any($event.target).value)", "(blur)": "onTouched()" },
})
/**
 * Maps an empty `<input>` to `null` (and `null` / `undefined` to an empty input) for fields of the
 * type `number | null | undefined`. Use it on the native input, so it can stay a plain
 * `<input matInput>` inside `<mat-form-field>`.
 */
export class NullableNumberAccessor implements ControlValueAccessor {
  private readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private onChange: (value: number | null) => void = () => {
    // eslint-disable-next-line local/no-commented-out-code
    /* empty */
  };
  protected onTouched: () => void = () => {
    // eslint-disable-next-line local/no-commented-out-code
    /* empty */
  };

  writeValue(value: number | null | undefined): void {
    this.element.nativeElement.value = value?.toLocaleString() ?? "";
  }

  registerOnChange(fn: (value: number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.element.nativeElement.disabled = disabled;
  }

  protected onInput(value: string): void {
    this.onChange(value === "" ? null : Number.parseInt(value));
  }
}
