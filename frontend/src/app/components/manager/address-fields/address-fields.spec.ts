import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { Address } from '../../../models/user-list.models';
import { addressOf, addressRules, emptyAddress } from './address-fields';

const MAIN: Address = {
  type: 'MAIN',
  line2: 'Bât. A',
  line3: '',
  line4: '12 rue du Sport',
  line5: '',
  postalCode: '69000',
  city: 'Lyon',
  country: 'France',
};

describe('addressOf', () => {
  it('returns the address of this type, without its type', () => {
    const { type, ...expected } = MAIN;
    expect(type).toBe('MAIN');
    expect(addressOf([MAIN], 'MAIN')).toEqual(expected);
  });

  it('returns an empty address when there is none of this type', () => {
    expect(addressOf([MAIN], 'BILLING')).toEqual(emptyAddress());
  });
});

describe('addressRules', () => {
  const addressForm = () =>
    TestBed.runInInjectionContext(() => form(signal(emptyAddress()), (path) => addressRules(path)));

  it('accepts the MPD lengths', () => {
    const address = addressForm();
    address.line4().value.set('x'.repeat(38));
    address.postalCode().value.set('x'.repeat(15));
    address.city().value.set('x'.repeat(38));
    address.country().value.set('x'.repeat(38));
    expect(address().invalid()).toBe(false);
  });

  it('refuses a line, a postal code, a city or a country that is too long', () => {
    const address = addressForm();
    address.line2().value.set('x'.repeat(39));
    address.postalCode().value.set('x'.repeat(16));
    address.city().value.set('x'.repeat(39));
    address.country().value.set('x'.repeat(39));
    expect(address.line2().invalid()).toBe(true);
    expect(address.postalCode().invalid()).toBe(true);
    expect(address.city().invalid()).toBe(true);
    expect(address.country().invalid()).toBe(true);
  });
});
