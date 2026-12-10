import { TestBed } from '@angular/core/testing';
import type { Mock } from 'vitest';
import { UserDetails } from '../../../models/user-list.models';
import { Auth } from '../../../services/auth/auth';
import { UserService } from '../../../services/data/user/user.service';
import { ProfilePage } from './profile-page';

const DETAILS: UserDetails = {
  id: 7,
  lastName: 'Martin',
  firstName: 'Léa',
  email: 'lea@example.test',
  role: null,
  personActive: true,
  userActive: true,
  titleId: 2,
  birthDate: '1990-05-01',
  phone: '0600000000',
  addresses: [],
};

describe('ProfilePage', () => {
  let service: {
    getTitles: Mock;
    getById: Mock;
    getSubscriptions: Mock;
    update: Mock;
    terminateSubscription: Mock;
  };

  const create = async () => {
    const fixture = TestBed.createComponent(ProfilePage);
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
    return fixture;
  };
  const input = (root: HTMLElement, id: string) => root.querySelector<HTMLInputElement>(`#${id}`)!;
  const button = (root: HTMLElement, text: string) =>
    [...root.querySelectorAll('button')].find((b) => b.textContent?.trim() === text)!;

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.open = true;
    });
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.open = false;
    });
    service = {
      getTitles: vi.fn().mockResolvedValue([{ id: 2, label: 'Mme' }]),
      getById: vi.fn().mockResolvedValue(DETAILS),
      getSubscriptions: vi.fn().mockResolvedValue([
        {
          id: 3,
          name: 'Mensuel',
          startDate: '2026-11-01',
          endDate: '2027-12-01',
          status: 'ACTIVE',
        },
      ]),
      update: vi.fn().mockResolvedValue({ ...DETAILS, phone: '0611111111' }),
      terminateSubscription: vi.fn().mockResolvedValue(undefined),
    };
    TestBed.configureTestingModule({
      imports: [ProfilePage],
      providers: [
        { provide: UserService, useValue: service },
        {
          provide: Auth,
          useValue: { user: () => ({ id: 1, personId: 7 }), updateProfile: vi.fn() },
        },
      ],
    });
  });

  it('loads only the person linked to the account, read-only', async () => {
    const root = (await create()).nativeElement as HTMLElement;
    expect(service.getById).toHaveBeenCalledWith(7);
    expect(input(root, 'profile-last-name').value).toBe('Martin');
    expect(input(root, 'profile-last-name').readOnly).toBe(true);
  });

  it('edits then restores the saved values on cancel', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    button(root, 'Modifier').click();
    await fixture.whenStable();
    const field = input(root, 'profile-last-name');
    field.value = 'Autre';
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    button(root, 'Annuler').click();
    await fixture.whenStable();
    expect(input(root, 'profile-last-name').value).toBe('Martin');
    expect(service.update).not.toHaveBeenCalled();
  });

  it('blocks the save when a field is too long', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    button(root, 'Modifier').click();
    await fixture.whenStable();
    const field = input(root, 'profile-phone');
    field.value = '0'.repeat(17);
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    root.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(service.update).not.toHaveBeenCalled();
  });

  it('saves the person with its own id', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    button(root, 'Modifier').click();
    await fixture.whenStable();
    root.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(service.update).toHaveBeenCalledWith(7, expect.objectContaining({ lastName: 'Martin' }));
    expect(root.querySelector('[role="status"]')?.textContent).toContain(
      'Informations enregistrées.',
    );
  });

  it('asks for a confirmation before terminating a subscription', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    button(root, 'Résilier').click();
    await fixture.whenStable();
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
    expect(service.terminateSubscription).not.toHaveBeenCalled();

    button(root, 'Confirmer la résiliation').click();
    await fixture.whenStable();
    expect(service.terminateSubscription).toHaveBeenCalledWith(7, 3, expect.any(String));
    expect(root.querySelector('[role="status"]')?.textContent).toContain('Abonnement résilié.');
  });

  it('refuses an end date after the planned end', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    button(root, 'Résilier').click();
    await fixture.whenStable();
    const date = input(root, 'profile-end-date');
    date.value = '2028-01-01';
    date.dispatchEvent(new Event('input'));
    button(root, 'Confirmer la résiliation').click();
    await fixture.whenStable();
    expect(service.terminateSubscription).not.toHaveBeenCalled();
  });

  it('says when the e-mail is already used', async () => {
    service.update.mockRejectedValue(new Error('EMAIL_TAKEN'));
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    button(root, 'Modifier').click();
    await fixture.whenStable();
    root.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(root.querySelector('[role="alert"]')?.textContent).toContain(
      'Cette adresse mail est déjà utilisée',
    );
  });

  it('does not validate the hidden billing address', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    button(root, 'Modifier').click();
    await fixture.whenStable();
    const same = input(root, 'same-billing');
    expect(same.checked).toBe(true);
    same.click();
    await fixture.whenStable();
    const city = input(root, 'billing-address-city');
    city.value = 'x'.repeat(40);
    city.dispatchEvent(new Event('input'));
    same.click();
    await fixture.whenStable();
    root.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(service.update).toHaveBeenCalled();
  });

  it('creates an address for a person without one', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    expect(input(root, 'main-address-city').value).toBe('');
    button(root, 'Modifier').click();
    await fixture.whenStable();
    const city = input(root, 'main-address-city');
    city.value = 'Tours';
    city.dispatchEvent(new Event('input'));
    root.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(service.update).toHaveBeenCalledWith(
      7,
      expect.objectContaining({
        addresses: [
          expect.objectContaining({ type: 'MAIN', city: 'Tours' }),
          expect.objectContaining({ type: 'BILLING', city: 'Tours' }),
        ],
      }),
    );
  });

  it('refuses an end date before the start of the subscription', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    button(root, 'Résilier').click();
    await fixture.whenStable();
    const date = input(root, 'profile-end-date');
    date.value = '2026-10-01';
    date.dispatchEvent(new Event('input'));
    button(root, 'Confirmer la résiliation').click();
    await fixture.whenStable();
    expect(service.terminateSubscription).not.toHaveBeenCalled();
    expect(root.textContent).toContain(
      "La date de fin ne peut pas précéder le début de l'abonnement.",
    );
  });

  it('shows an error when the profile cannot be loaded', async () => {
    service.getById.mockRejectedValue(new Error('down'));
    const root = (await create()).nativeElement as HTMLElement;
    expect(root.querySelector('[role="alert"]')?.textContent).toContain(
      'Impossible de charger vos informations.',
    );
  });
});
