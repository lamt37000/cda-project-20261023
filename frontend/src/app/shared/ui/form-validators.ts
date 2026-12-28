import { min, required, SchemaPath, validate } from '@angular/forms/signals';

/**
 * Required text of at most `maxLength` characters, spaces around the text ignored.
 * `label` starts the error messages, e.g. « Le code est obligatoire. ».
 */
export function trimmedText(path: SchemaPath<string>, maxLength: number, label: string): void {
  required(path, { message: `${label} est obligatoire.` });
  validate(path, ({ value }) => {
    const text = value().trim();
    if (value() !== '' && text === '') {
      return { kind: 'required', message: `${label} est obligatoire.` };
    }
    return text.length > maxLength
      ? { kind: 'maxLength', message: `${label} fait ${maxLength} caractères maximum.` }
      : undefined;
  });
}

/**
 * Required whole number of at least `minValue`.
 * `label` starts the error messages, e.g. « La capacité est obligatoire. ».
 */
export function wholeNumber(
  path: SchemaPath<number | null>,
  minValue: number,
  label: string,
): void {
  required(path, { message: `${label} est obligatoire.` });
  min(path, minValue, { message: `${label} doit être d'au moins ${minValue}.` });
  validate(path, ({ value }) =>
    value() === null || Number.isInteger(value())
      ? undefined
      : { kind: 'integer', message: `${label} doit être un nombre entier.` },
  );
}

export function optionalWholeNumber(path: SchemaPath<number | null>, label: string): void {
  validate(path, ({ value }) => {
    const number = value();
    return number === null || (Number.isInteger(number) && number >= 0)
      ? undefined
      : { kind: 'integer', message: `${label} : saisissez un nombre entier positif.` };
  });
}
