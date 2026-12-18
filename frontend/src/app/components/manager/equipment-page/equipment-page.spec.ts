import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { EquipmentListItem, EquipmentSearch } from '../../../models/equipment.models';
import {
  EquipmentInUseError,
  EquipmentService,
} from '../../../services/data/equipment/equipment.service';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { EquipmentPage } from './equipment-page';

const EQUIPMENT: EquipmentListItem[] = [
  {
    id: 1,
    code: 'MAT-01',
    name: 'Tapis de course',
    description: '',
    reference: 'TC-2000',
    type: 'CARDIO',
    quantity: 4,
    statusCounts: { GOOD: 4, TO_REPAIR: 0, BROKEN: 0 },
  },
  {
    id: 6,
    code: 'MAT-06',
    name: 'Banc de musculation',
    description: '',
    reference: 'BM-300',
    type: 'STRENGTH',
    quantity: 4,
    statusCounts: { GOOD: 3, TO_REPAIR: 0, BROKEN: 1 },
  },
];

function fakeService(): EquipmentService {
  return {
    search: vi.fn(async ({ page, pageSize }: EquipmentSearch) => ({
      items: EQUIPMENT.slice((page - 1) * pageSize, page * pageSize),
      total: EQUIPMENT.length,
    })),
    getById: vi.fn(async (id: number) => EQUIPMENT.find((e) => e.id === id)),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(async () => undefined),
  };
}

describe('EquipmentPage', () => {
  let service: EquipmentService;

  async function createPage(): Promise<ComponentFixture<EquipmentPage>> {
    service = fakeService();
    TestBed.configureTestingModule({
      imports: [EquipmentPage],
      providers: [{ provide: EquipmentService, useValue: service }],
    });
    const fixture = TestBed.createComponent(EquipmentPage);
    await fixture.whenStable();
    return fixture;
  }

  function rowTexts(fixture: ComponentFixture<EquipmentPage>): string[] {
    return Array.from(fixture.nativeElement.querySelectorAll('tbody tr'), (row: Element) =>
      (row.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );
  }

  function button(fixture: ComponentFixture<EquipmentPage>, label: string): HTMLButtonElement {
    return fixture.nativeElement.querySelector(`button[aria-label="${label}"]`);
  }

  function dialogTitle(fixture: ComponentFixture<EquipmentPage>): string {
    return fixture.nativeElement.querySelector('app-equipment-edit-dialog h2').textContent;
  }

  /** Messages shown in the toasts. */
  function toastMessages(): string[] {
    return TestBed.inject(ToastService)
      .toasts()
      .map((toast) => toast.message);
  }

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('lists the equipment with its type and one badge per state of its units', async () => {
    const fixture = await createPage();

    const rows = rowTexts(fixture);
    expect(rows[0]).toBe('MAT-01 Tapis de course Cardio 4 Bon 4');
    expect(rows[1]).toContain('Banc de musculation Force 3 Bon');
    expect(rows[1]).toContain('1 Hors service');
    expect(service.search).toHaveBeenCalledWith({ query: '', page: 1, pageSize: 10 });
  });

  it('opens the creation dialog from "+ Ajouter"', async () => {
    const fixture = await createPage();

    const add = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((b) => b.textContent?.includes('+ Ajouter'));
    add?.click();
    await fixture.whenStable();

    expect(dialogTitle(fixture)).toContain('Nouveau matériel');
  });

  it('opens the edition dialog from the row edit button', async () => {
    const fixture = await createPage();

    button(fixture, 'Modifier Banc de musculation').click();
    await fixture.whenStable();

    expect(dialogTitle(fixture)).toContain('Modifier le matériel');
  });

  it('opens the page of the units of the equipment from its row', async () => {
    const fixture = await createPage();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    button(fixture, 'Exemplaires de Banc de musculation').click();

    expect(navigate).toHaveBeenCalledWith(['/resources', 6], { queryParams: {} });
  });

  it('passes the searched serial number to the page of the units', async () => {
    const fixture = await createPage();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    // « bm300-1905-061 » is not in the code, the name or the reference: it is a serial number.
    fixture.componentInstance['filterModel'].set({ query: ' bm300-1905-061 ' });
    await fixture.whenStable();
    button(fixture, 'Exemplaires de Banc de musculation').click();

    expect(navigate).toHaveBeenCalledWith(['/resources', 6], {
      queryParams: { serial: 'bm300-1905-061' },
    });
  });

  it('shows all the units when the search found the equipment by its code or name', async () => {
    const fixture = await createPage();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    fixture.componentInstance['filterModel'].set({ query: 'banc' });
    await fixture.whenStable();
    button(fixture, 'Exemplaires de Banc de musculation').click();

    expect(navigate).toHaveBeenCalledWith(['/resources', 6], { queryParams: {} });
  });

  it('deletes an equipment after confirmation and reloads the list', async () => {
    vi.stubGlobal(
      'confirm',
      vi.fn(() => true),
    );
    const fixture = await createPage();

    button(fixture, 'Supprimer Banc de musculation').click();
    await fixture.whenStable();

    expect(service.delete).toHaveBeenCalledWith(6);
    expect(toastMessages()).toEqual(['Le matériel « Banc de musculation » a été supprimé.']);
    expect(service.search).toHaveBeenCalledTimes(2);
  });

  it('does not delete when the confirmation is refused', async () => {
    vi.stubGlobal(
      'confirm',
      vi.fn(() => false),
    );
    const fixture = await createPage();

    button(fixture, 'Supprimer Banc de musculation').click();
    await fixture.whenStable();

    expect(service.delete).not.toHaveBeenCalled();
  });

  it('explains why an equipment in use cannot be deleted', async () => {
    vi.stubGlobal(
      'confirm',
      vi.fn(() => true),
    );
    const fixture = await createPage();
    vi.mocked(service.delete).mockRejectedValue(new EquipmentInUseError(1));

    button(fixture, 'Supprimer Tapis de course').click();
    await fixture.whenStable();

    expect(toastMessages()[0]).toContain('a des exemplaires');
  });

  it('reloads the list after a save and removes the dialog when it closes', async () => {
    const fixture = await createPage();
    fixture.componentInstance['creating'].set(true);
    await fixture.whenStable();
    const dialog = fixture.debugElement.query(
      (element) => element.name === 'app-equipment-edit-dialog',
    );

    dialog.triggerEventHandler('saved');
    await fixture.whenStable();
    expect(service.search).toHaveBeenCalledTimes(2);

    dialog.triggerEventHandler('closed');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-equipment-edit-dialog')).toBeNull();
  });
});
