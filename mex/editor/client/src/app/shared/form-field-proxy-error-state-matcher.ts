import type { Signal } from "@angular/core";
import { inject } from "@angular/core";
import type { FormControl, FormGroupDirective, NgForm } from "@angular/forms";
import type { Field } from "@angular/forms/signals";
import { ErrorStateMatcher } from "@angular/material/core";

/**
 * Error state of the host form field used for error matching.
 */
export class FormFieldProxyErrorStateMatcher extends ErrorStateMatcher {
  protected readonly defaultErrorStateMatcher = inject(ErrorStateMatcher);

  constructor(
    protected readonly formField: Signal<Field<unknown>>,
    protected log = false,
  ) {
    super();
  }

  isInErrorState() {
    return this.defaultErrorStateMatcher.isSignalErrorState
      ? this.defaultErrorStateMatcher.isSignalErrorState(this.formField())
      : false;
  }

  override isErrorState(
    _control: FormControl | null,
    _formObj: FormGroupDirective | NgForm | null,
  ): boolean {
    return this.isInErrorState();
  }

  override isSignalErrorState(_field: Field<unknown> | null): boolean {
    return this.isInErrorState();
  }
}
