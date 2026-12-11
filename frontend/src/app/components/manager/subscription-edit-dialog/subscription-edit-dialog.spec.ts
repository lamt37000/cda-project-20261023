import type { Mock } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subscription } from '../../../models/subscription.models';
import {
  DuplicateSubscriptionCodeError,
  SubscriptionService,
} from '../../../services/data/subscription/subscription.service';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { SubscriptionEditDialog } from './subscription-edit-dialog';

const SUBSCRIPTION: Subscription = {
  id: 2,
  code: 'ABO-3M',
  name: 'Trimestriel',
  description: 'Sur trois mois.',
  durationDays: 90,
  price: 80,
  isActive: true,
};

describe('SubscriptionEditDialog', () => {
  let update: Mock<SubscriptionService['update']>;
  let create: Mock<SubscriptionService['create']>;

  async function createDialog(
    subscription: Subscription | null = SUBSCRIPTION,
  ): Promise<ComponentFixture<SubscriptionEditDialog>> {
    const service: SubscriptionService = {
      search: vi.fn(),
      getById: vi.fn(async () => subscription ?? undefined),
      create,
      update,
    };
    TestBed.configureTestingModule({
      imports: [SubscriptionEditDialog],
      providers: [{ provide: SubscriptionService, useValue: service }],
    });
    const fixture = TestBed.createComponent(SubscriptionEditDialog);
    fixture.componentRef.setInput('subscription', subscription ?? undefined);
    await fixture.whenStable();
    return fixture;
  }

  function field(fixture: ComponentFixture<SubscriptionEditDialog>, id: string): HTMLInputElement {
    return fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement;
  }

  function type(input: HTMLInputElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  async function submit(fixture: ComponentFixture<SubscriptionEditDialog>): Promise<void> {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  /** Messages shown in the toasts. */
  function toastMessages(): string[] {
    return TestBed.inject(ToastService)
      .toasts()
      .map((toast) => toast.message);
  }

  beforeEach(() => {
    create = vi.fn<SubscriptionService['create']>(async (data) => ({ ...data, id: 99 }));
    update = vi.fn<SubscriptionService['update']>(async (id, changes) => ({
      ...SUBSCRIPTION,
      ...changes,
      id,
    }));
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    });
  });

  it('opens as a modal pre-filled with the subscription', async () => {
    const fixture = await createDialog();

    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('h2').textContent).toContain(
      "Modifier l'abonnement",
    );
    expect(field(fixture, 'subscription-code').value).toBe('ABO-3M');
    expect(field(fixture, 'subscription-name').value).toBe('Trimestriel');
    expect(field(fixture, 'subscription-description').value).toBe('Sur trois mois.');
    expect(field(fixture, 'subscription-duration').value).toBe('90');
    expect(field(fixture, 'subscription-price').value).toBe('80');
    expect(field(fixture, 'subscription-active').checked).toBe(true);
  });

  it('saves the changes, emits saved and closes', async () => {
    const fixture = await createDialog();
    const saved = vi.fn();
    const closed = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);
    fixture.componentInstance.closed.subscribe(closed);

    type(field(fixture, 'subscription-price'), '85.5');
    await submit(fixture);

    expect(update).toHaveBeenCalledWith(2, {
      code: 'ABO-3M',
      name: 'Trimestriel',
      description: 'Sur trois mois.',
      durationDays: 90,
      price: 85.5,
      isActive: true,
    });
    expect(saved).toHaveBeenCalled();
    expect(closed).toHaveBeenCalled();
    expect(toastMessages()).toEqual(["L'abonnement « Trimestriel » a été modifié."]);
  });

  it('does not save a negative price and shows the error', async () => {
    const fixture = await createDialog();

    type(field(fixture, 'subscription-price'), '-1');
    await submit(fixture);

    expect(update).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('#subscription-price-error')?.textContent).toContain(
      'négatif',
    );
  });

  it('shows an error and stays open when saving fails', async () => {
    update.mockRejectedValue(new Error('boom'));
    const fixture = await createDialog();
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);

    await submit(fixture);

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain('échoué');
    expect(closed).not.toHaveBeenCalled();
  });

  it('tells when the code is already used', async () => {
    update.mockRejectedValue(new DuplicateSubscriptionCodeError('ABO-3M'));
    const fixture = await createDialog();

    await submit(fixture);

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'déjà utilisé',
    );
    expect(toastMessages()).toEqual([]);
  });

  it('trims the text fields before saving', async () => {
    const fixture = await createDialog();

    type(field(fixture, 'subscription-code'), '  ABO-3M  ');
    type(field(fixture, 'subscription-name'), ' Trimestriel ');
    await submit(fixture);

    expect(update).toHaveBeenCalledWith(
      2,
      expect.objectContaining({ code: 'ABO-3M', name: 'Trimestriel' }),
    );
  });

  it.each([
    ['a blank label', 'subscription-name', '   '],
    ['a decimal duration', 'subscription-duration', '1.5'],
    ['a price with more than 2 decimals', 'subscription-price', '10.999'],
  ])('does not save %s', async (_case, id, value) => {
    const fixture = await createDialog();

    type(field(fixture, id), value);
    await submit(fixture);

    expect(update).not.toHaveBeenCalled();
  });

  it('accepts a price with 2 decimals', async () => {
    const fixture = await createDialog();

    type(field(fixture, 'subscription-price'), '0.07');
    await submit(fixture);

    expect(update).toHaveBeenCalledWith(2, expect.objectContaining({ price: 0.07 }));
  });

  describe('without subscription (creation)', () => {
    it('opens empty with the creation title', async () => {
      const fixture = await createDialog(null);

      expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Nouvel abonnement');
      expect(field(fixture, 'subscription-code').value).toBe('');
      expect(field(fixture, 'subscription-duration').value).toBe('');
      expect(field(fixture, 'subscription-active').checked).toBe(true);
    });

    it('creates the subscription, emits saved and closes', async () => {
      const fixture = await createDialog(null);
      const saved = vi.fn();
      fixture.componentInstance.saved.subscribe(saved);

      type(field(fixture, 'subscription-code'), 'ABO-6M');
      type(field(fixture, 'subscription-name'), 'Semestriel');
      type(field(fixture, 'subscription-duration'), '180');
      type(field(fixture, 'subscription-price'), '99');
      await submit(fixture);

      expect(create).toHaveBeenCalledWith({
        code: 'ABO-6M',
        name: 'Semestriel',
        description: '',
        durationDays: 180,
        price: 99,
        isActive: true,
      });
      expect(update).not.toHaveBeenCalled();
      expect(saved).toHaveBeenCalled();
    });

    it('does not create an empty form', async () => {
      const fixture = await createDialog(null);

      await submit(fixture);

      expect(create).not.toHaveBeenCalled();
    });

    it('does not accept a code longer than 10 characters', async () => {
      const fixture = await createDialog(null);

      type(field(fixture, 'subscription-code'), 'ABO-TROP-LONG');
      type(field(fixture, 'subscription-name'), 'Long');
      type(field(fixture, 'subscription-duration'), '1');
      type(field(fixture, 'subscription-price'), '10');
      await submit(fixture);

      expect(create).not.toHaveBeenCalled();
    });
  });
});
