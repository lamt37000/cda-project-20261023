import { priceDigits, savingOf, Subscription, toPlanOffer } from './subscription.models';

const PLAN: Subscription = {
  id: 1,
  code: 'ABO',
  name: 'Formule',
  description: '',
  durationDays: 30,
  price: 30,
  isActive: true,
};

describe('toPlanOffer', () => {
  it('rounds the duration to whole months and computes the price per month', () => {
    expect(toPlanOffer(PLAN)).toMatchObject({ months: 1, monthlyPrice: 30 });
    expect(toPlanOffer({ ...PLAN, durationDays: 90, price: 80 })).toMatchObject({ months: 3 });
    expect(toPlanOffer({ ...PLAN, durationDays: 365, price: 120 })).toMatchObject({
      months: 12,
      monthlyPrice: 10,
    });
  });

  it('counts at least one month', () => {
    expect(toPlanOffer({ ...PLAN, durationDays: 7 }).months).toBe(1);
  });
});

describe('priceDigits', () => {
  it('shows no decimals for a round price and two otherwise', () => {
    expect(priceDigits(30)).toBe('1.0-0');
    expect(priceDigits(26.666)).toBe('1.2-2');
    expect(priceDigits(120.5)).toBe('1.2-2');
  });
});

describe('savingOf', () => {
  const monthly = toPlanOffer({ ...PLAN, name: 'Mensuel', durationDays: 30, price: 30 });
  const quarterly = toPlanOffer({ ...PLAN, id: 2, durationDays: 90, price: 80 });
  const yearly = toPlanOffer({ ...PLAN, id: 3, durationDays: 365, price: 120 });
  const offers = [yearly, monthly, quarterly];

  it('compares a longer plan with the shortest one paid for as many months', () => {
    expect(savingOf(yearly, offers)).toEqual({
      amount: 240,
      rate: 240 / 360,
      referenceName: 'Mensuel',
    });
    expect(savingOf(quarterly, offers)).toMatchObject({ amount: 10, referenceName: 'Mensuel' });
  });

  it('saves nothing on the shortest plan, nor on a plan that is not cheaper', () => {
    expect(savingOf(monthly, offers)).toBeNull();
    const expensive = toPlanOffer({ ...PLAN, id: 4, durationDays: 90, price: 95 });
    expect(savingOf(expensive, [monthly, expensive])).toBeNull();
    expect(savingOf(yearly, [yearly])).toBeNull();
  });
});
