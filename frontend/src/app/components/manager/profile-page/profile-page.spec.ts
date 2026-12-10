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
          endDate: '2026-12-01',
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
        { provide: Auth, useValue: { user: () => ({ id: 1, personId: 7 }) } },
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
    expect(root.textContent).toContain("La date de fin doit être après le début de l'abonnement.");
  });

  it('shows an error when the profile cannot be loaded', async () => {
    service.getById.mockRejectedValue(new Error('down'));
    const root = (await create()).nativeElement as HTMLElement;
    expect(root.querySelector('[role="alert"]')?.textContent).toContain(
      'Impossible de charger vos informations.',
    );
  });
});
