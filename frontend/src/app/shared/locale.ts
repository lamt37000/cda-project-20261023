import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { LOCALE_ID, Provider } from '@angular/core';

/**
 * French as the default locale of the locale-aware pipes and functions
 * (`date`, `currency`, `number`, `percent`, `formatDate`…).
 * A page can still pass another locale to a pipe or provide its own LOCALE_ID.
 * Also use it in the tests of the components that use these pipes.
 */
export function provideFrenchLocale(): Provider {
  registerLocaleData(localeFr);
  return { provide: LOCALE_ID, useValue: 'fr-FR' };
}
