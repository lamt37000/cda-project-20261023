import { ComponentFixture, TestBed } from '@angular/core/testing';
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

  const edit = async (fixture: ComponentFixture<ProfilePage>) => {
    button(fixture.nativeElement, 'Modifier').click();
    await fixture.whenStable();
  };

  beforeEach(() => {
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

  it('shows the end date of each subscription, without termination', async () => {
    const root = (await create()).nativeElement as HTMLElement;
    expect(root.textContent).toContain('Date de fin : 1 décembre 2027');
    expect(button(root, 'Résilier')).toBeUndefined();
  });

  it('loads only the person linked to the account, read-only until « Modifier »', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    expect(service.getById).toHaveBeenCalledWith(7);
    expect(input(root, 'profile-email').value).toBe('lea@example.test');
    expect(input(root, 'profile-email').disabled).toBe(true);
    expect(button(root, 'Enregistrer')).toBeUndefined();
    await edit(fixture);
    expect(input(root, 'profile-email').disabled).toBe(false);
    expect(button(root, 'Modifier')).toBeUndefined();
    expect(button(root, 'Annuler')).toBeDefined();
    expect(button(root, 'Enregistrer')).toBeDefined();
  });

  it('points to « Modifier » when a field is clicked before editing', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    const field = input(root, 'profile-email').closest('app-input-field')!;
    field.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await fixture.whenStable();
    expect(root.textContent).toContain('Cliquez sur « Modifier » pour changer vos informations.');
    expect(document.activeElement).toBe(button(root, 'Modifier'));
    await edit(fixture);
    expect(root.textContent).not.toContain('Cliquez sur « Modifier »');
  });

  it('gives no hint for the name, which stays locked', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    const field = input(root, 'profile-last-name').closest('app-input-field')!;
    field.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await fixture.whenStable();
    expect(root.textContent).not.toContain('Cliquez sur « Modifier »');
  });

  it('shows the name disabled and says who can change it', async () => {
    const root = (await create()).nativeElement as HTMLElement;
    expect(input(root, 'profile-last-name').value).toBe('Martin');
    expect(input(root, 'profile-first-name').value).toBe('Léa');
    expect(input(root, 'profile-last-name').disabled).toBe(true);
    expect(input(root, 'profile-first-name').disabled).toBe(true);
    expect(root.querySelector('#profile-name-help')?.textContent).toContain(
      "contactez l'accueil de votre salle",
    );
  });

  it('never sends the name, even when the page is tampered with', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    await edit(fixture);
    const lastName = input(root, 'profile-last-name');
    lastName.disabled = false;
    lastName.value = 'Autre';
    lastName.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    root.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    const [, changes] = service.update.mock.calls[0];
    expect(changes).not.toHaveProperty('lastName');
    expect(changes).not.toHaveProperty('firstName');
  });

  it('restores the saved values on cancel', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    await edit(fixture);
    const field = input(root, 'profile-phone');
    field.value = '0699999999';
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    button(root, 'Annuler').click();
    await fixture.whenStable();
    expect(input(root, 'profile-phone').value).toBe('0600000000');
    expect(input(root, 'profile-phone').disabled).toBe(true);
    expect(service.update).not.toHaveBeenCalled();
  });

  it('blocks the save when a field is too long', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    await edit(fixture);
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
    root.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(service.update).toHaveBeenCalledWith(
      7,
      expect.objectContaining({ email: 'lea@example.test', phone: '0600000000', titleId: 2 }),
    );
    expect(root.querySelector('#profile-notice')?.textContent).toContain(
      'Informations enregistrées.',
    );
  });

  it('says when the e-mail is already used', async () => {
    service.update.mockRejectedValue(new Error('EMAIL_TAKEN'));
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(root.querySelector('[role="alert"]')?.textContent).toContain(
      'Cette adresse mail est déjà utilisée',
    );
  });

  it('does not validate the hidden billing address', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    await edit(fixture);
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

  it('says where the bills go when the billing address is the main one', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain("Vos factures seront envoyées à l'adresse principale.");
    expect(root.querySelector('#billing-address-city')).toBeNull();
    await edit(fixture);
    input(root, 'same-billing').click();
    await fixture.whenStable();
    expect(root.textContent).not.toContain("Vos factures seront envoyées à l'adresse principale.");
    expect(input(root, 'billing-address-city')).not.toBeNull();
  });

  it('creates an address for a person without one', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    await edit(fixture);
    expect(input(root, 'main-address-city').value).toBe('');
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

  it('shows an error when the profile cannot be loaded', async () => {
    service.getById.mockRejectedValue(new Error('down'));
    const root = (await create()).nativeElement as HTMLElement;
    expect(root.querySelector('[role="alert"]')?.textContent).toContain(
      'Impossible de charger vos informations.',
    );
  });
});
