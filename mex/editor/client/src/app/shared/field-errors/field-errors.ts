import { Component, input } from "@angular/core";
import type { ValidationError } from "@angular/forms/signals";

import { FieldError } from "../field-error/field-error";

@Component({
  imports: [FieldError],
  selector: "mex-field-errors",
  styleUrl: "./field-errors.scss",
  templateUrl: "./field-errors.html",
})
/**
 * Component to show all errors of a field.
 */
export class FieldErrors {
  errors = input.required<ValidationError.WithFieldTree[]>();
  fieldLabel = input<string>();

  showErrorsWithoutTouch = input(false);
}
