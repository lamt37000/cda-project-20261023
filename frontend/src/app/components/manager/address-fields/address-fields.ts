import { Component, input } from '@angular/core';
import { FieldTree, FormField, maxLength, SchemaPathTree } from '@angular/forms/signals';
import { Address, AddressType } from '../../../models/user-list.models';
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

/** The saved address of this type as form values (all empty when there is none). */
export const addressOf = (addresses: Address[], type: AddressType): AddressForm => {
  const { line2, line3, line4, line5, postalCode, city, country } =
    addresses.find((a) => a.type === type) ?? emptyAddress();
  return { line2, line3, line4, line5, postalCode, city, country };
};

/** MPD lengths of ADDRESSES (city as in the SQL dump: 38). */
export function addressRules(address: SchemaPathTree<AddressForm>): void {
  for (const line of [address.line2, address.line3, address.line4, address.line5]) {
    maxLength(line, 38, { message: 'Cette ligne est trop longue (38 max).' });
  }
  maxLength(address.postalCode, 15, { message: 'Le code postal est trop long (15 max).' });
  maxLength(address.city, 38, { message: 'La localité est trop longue (38 max).' });
  maxLength(address.country, 38, { message: 'Le pays est trop long (38 max).' });
}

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
