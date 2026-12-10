import { Component, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { FORM_CONTROLS } from '../../../shared/ui/form-controls';

export type AddressForm = {
  line2: string;
  line3: string;
  line4: string;
  line5: string;
  postalCode: string;
  city: string;
  country: string;
};

export const emptyAddress = (): AddressForm => ({
  line2: '',
  line3: '',
  line4: '',
  line5: '',
  postalCode: '',
  city: '',
  country: '',
});

@Component({
  selector: 'app-address-fields',
  imports: [FormField, FORM_CONTROLS],
  templateUrl: './address-fields.html',
  host: { class: 'flex flex-col gap-3' },
})
export class AddressFields {
  readonly address = input.required<FieldTree<AddressForm>>();
  /** Prefix of the field ids, so two addresses can be on the same page. */
  readonly idPrefix = input.required<string>();
}
