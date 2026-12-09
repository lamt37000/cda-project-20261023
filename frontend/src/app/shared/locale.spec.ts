import { formatCurrency, formatDate } from '@angular/common';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideFrenchLocale } from './locale';

describe('provideFrenchLocale', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideFrenchLocale()] });
  });

  it('sets French as the default locale', () => {
    expect(TestBed.inject(LOCALE_ID)).toBe('fr-FR');
  });

  it('formats dates and prices in French', () => {
    const locale = TestBed.inject(LOCALE_ID);
    expect(formatDate('2026-11-09T09:00:00', 'EEE d MMMM · HH:mm', locale)).toBe(
      'lun. 9 novembre · 09:00',
    );
    expect(formatDate('2026-12-01', 'd MMMM y', locale)).toBe('1 décembre 2026');
    expect(formatCurrency(30, locale, '€')).toBe('30,00 €');
  });
});
