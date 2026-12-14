import { JsonPipe } from "@angular/common";
import { Component, signal } from "@angular/core";
import { form, FormField, validateStandardSchema } from "@angular/forms/signals";
import { MatSlideToggle } from "@angular/material/slide-toggle";

import { LinkEditor } from "../../../shared/form-controls/link-editor/link-editor";
import { NumberEditor } from "../../../shared/form-controls/number-editor/number-editor";
import { StringEditor } from "../../../shared/form-controls/string-editor/string-editor";
import { TextEditor } from "../../../shared/form-controls/text-editor/text-editor";
import type { LinkFormModel, TextFormModel } from "../../../shared/models";
import { LinkFormModelSchema, TextFormModelSchema } from "../../../shared/models";

@Component({
  imports: [
    FormField,
    JsonPipe,
    LinkEditor,
    MatSlideToggle,
    NumberEditor,
    StringEditor,
    TextEditor,
  ],
  selector: "mex-form-value-control-test-page",
  styleUrl: "./form-value-control-test-page.scss",
  templateUrl: "./form-value-control-test-page.html",
})
/**
 * Testpage for some form value controls.
 */
export class FormValueControlTestPage {
  stringModel = signal<string>(null as unknown as string);
  allowNullableString = signal(false);
  stringForm = form(this.stringModel);

  numberModel = signal<number>(Number.NaN as unknown as number);
  allowNullableNumber = signal(false);
  numberForm = form(this.numberModel);

  linkModel = signal<LinkFormModel>(null as unknown as LinkFormModel);
  allowNullableLink = signal(false);
  linkForm = form(this.linkModel, (path) => validateStandardSchema(path, LinkFormModelSchema));

  textModel = signal<TextFormModel>(null as unknown as TextFormModel);
  allowNullableText = signal(false);
  textForm = form(this.textModel, (path) => validateStandardSchema(path, TextFormModelSchema));
}
