import { provideAppInitializer } from "@angular/core";
import z from "zod";

/**
 * Provider to initialize Zod.
 */
export const zodInitProvider = provideAppInitializer(() => {
  z.config({
    // eslint-disable-next-line complexity
    customError: (iss) => {
      switch (iss.code) {
        case "invalid_type":
          return "validation.invalidType";

        case "too_small":
          switch (iss.origin) {
            case "string":
              return "validation.minLength";
            case "array":
              return "validation.minItems";
            case "number":
            case "int":
            case "bigint":
              return "validation.min";
            case "date":
              return "validation.minDate";
            default:
              return "validation.tooSmall";
          }

        case "too_big":
          switch (iss.origin) {
            case "string":
              return "validation.maxLength";
            case "array":
              return "validation.maxItems";
            case "number":
            case "int":
            case "bigint":
              return "validation.max";
            case "date":
              return "validation.maxDate";
            default:
              return "validation.tooBig";
          }

        case "invalid_format":
          return `validation.invalidFormat.${iss.format}`;

        case "not_multiple_of":
          return "validation.notMultipleOf";

        case "unrecognized_keys":
          return "validation.unrecognizedKeys";

        case "invalid_union":
          return "validation.invalidUnion";

        case "invalid_key":
          return "validation.invalidKey";

        case "invalid_element":
          return "validation.invalidElement";

        case "invalid_value":
          return "validation.invalidValue";

        case "custom":
          return "validation.custom";

        default:
          return "validation.generic";
      }
    },
  });
});
