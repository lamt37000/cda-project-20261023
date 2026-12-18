import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIcons } from '@ng-icons/core';
import { lucideWrench } from '@ng-icons/lucide';
import { DataTable, DataTableAction, DataTableColumn } from './data-table';

type Row = { name: string; age: number; tags?: string[] };

const tone = (value: string): 'success' | 'danger' => (value === '36' ? 'success' : 'danger');

const COLUMNS: DataTableColumn<Row>[] = [
  {
    accessorKey: 'name',
    header: 'Nom',
    style: { link: (name) => ({ path: '/users', queryParams: { query: name } }) },
  },
  { accessorKey: 'age', header: 'Âge', style: { tone: (value) => tone(value) } },
  { accessorKey: 'tags', header: 'Tags', style: { badgeClass: (tag) => `badge-${tag}` } },
];

@Component({
  imports: [DataTable],
  providers: [provideIcons({ lucideWrench })],
  template: `<app-data-table
    caption="Test"
    [data]="rows()"
    [columns]="columns"
    [pageSize]="10"
    [totalItems]="totalItems()"
    [(page)]="page"
    emptyMessage="Rien à afficher."
    [editLabel]="editLabel()"
    (edit)="edited.set($event)"
    [deleteLabel]="deleteLabel()"
    (delete)="deleted.set($event)"
    [actions]="actions()"
  />`,
})
class Host {
  readonly columns = COLUMNS;
  readonly rows = signal<Row[]>([]);
  readonly totalItems = signal(0);
  readonly page = signal(1);
  readonly editLabel = signal<((row: Row) => string) | undefined>(undefined);
  readonly edited = signal<Row | undefined>(undefined);
  readonly deleteLabel = signal<((row: Row) => string) | undefined>(undefined);
  readonly deleted = signal<Row | undefined>(undefined);
  readonly actions = signal<DataTableAction<Row>[]>([]);
}

describe('DataTable', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;

  const el = (): HTMLElement => fixture.nativeElement;
  const bodyRows = (): HTMLElement[] => Array.from(el().querySelectorAll('tbody tr'));

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Host],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
  });

  it('renders the headers and one row per item', async () => {
    host.rows.set([
      { name: 'Ada', age: 36 },
      { name: 'Alan', age: 41 },
    ]);
    await fixture.whenStable();

    const headers = Array.from(el().querySelectorAll('th')).map((th) => th.textContent?.trim());
    expect(headers).toEqual(['Nom', 'Âge', 'Tags']);
    expect(bodyRows().length).toBe(2);
    expect(bodyRows()[0].textContent).toContain('Ada');
  });

  it('shows the empty message when there is no data', async () => {
    await fixture.whenStable();

    expect(bodyRows().length).toBe(1);
    expect(bodyRows()[0].textContent).toContain('Rien à afficher.');
  });

  it('shows a badge when the column has a tone', async () => {
    host.rows.set([{ name: 'Ada', age: 36 }]);
    await fixture.whenStable();

    const badge = bodyRows()[0].querySelector('td:nth-child(2) span');
    expect(badge?.textContent?.trim()).toBe('36');
    expect(badge?.className).toContain('text-success');
  });

  it('hides the pagination when everything fits on one page', async () => {
    host.totalItems.set(1);
    host.rows.set([{ name: 'Ada', age: 36 }]);
    await fixture.whenStable();

    expect(el().querySelector('nav')).toBeNull();
  });

  it('shows one button per page, from the total, and marks the current one', async () => {
    host.totalItems.set(25);
    host.page.set(3);
    host.rows.set([{ name: 'Ada', age: 36 }]);
    await fixture.whenStable();

    const labels = Array.from(el().querySelectorAll('nav button')).map((b) =>
      b.getAttribute('aria-label'),
    );
    expect(labels.filter((label) => /^Page \d+$/.test(label ?? ''))).toEqual([
      'Page 1',
      'Page 2',
      'Page 3',
    ]);
    expect(el().querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('3');
  });

  it('updates the bound page when a page button is clicked', async () => {
    host.totalItems.set(25);
    host.rows.set([{ name: 'Ada', age: 36 }]);
    await fixture.whenStable();

    el().querySelector<HTMLButtonElement>('button[aria-label="Page suivante"]')?.click();
    expect(host.page()).toBe(2);

    el().querySelector<HTMLButtonElement>('button[aria-label="Page 3"]')?.click();
    expect(host.page()).toBe(3);
  });

  it('shows no edit button by default', async () => {
    host.rows.set([{ name: 'Ada', age: 36 }]);
    await fixture.whenStable();

    expect(el().querySelector('tbody button')).toBeNull();
  });

  it('emits the row when its edit button is clicked', async () => {
    host.editLabel.set((row) => `Modifier ${row.name}`);
    host.rows.set([
      { name: 'Ada', age: 36 },
      { name: 'Alan', age: 41 },
    ]);
    await fixture.whenStable();

    el().querySelector<HTMLButtonElement>('button[aria-label="Modifier Alan"]')?.click();

    expect(host.edited()).toEqual({ name: 'Alan', age: 41 });
  });

  it('emits the row when its delete button is clicked', async () => {
    host.deleteLabel.set((row) => `Supprimer ${row.name}`);
    host.rows.set([{ name: 'Ada', age: 36 }]);
    await fixture.whenStable();

    expect(el().querySelector('button[aria-label^="Modifier"]')).toBeNull();
    el().querySelector<HTMLButtonElement>('button[aria-label="Supprimer Ada"]')?.click();

    expect(host.deleted()).toEqual({ name: 'Ada', age: 36 });
  });

  it('shows one badge per text of a badge column', async () => {
    host.rows.set([{ name: 'Ada', age: 36, tags: ['Cardio', 'Yoga'] }]);
    await fixture.whenStable();

    const badges = Array.from(bodyRows()[0].querySelectorAll('td:nth-child(3) span span'));
    expect(badges.map((badge) => badge.textContent?.trim())).toEqual(['Cardio', 'Yoga']);
    expect(badges[1].className).toContain('badge-Yoga');
  });

  it('shows the value of a link column as a link to its page', async () => {
    host.rows.set([{ name: 'Ada Lovelace', age: 36 }]);
    await fixture.whenStable();

    const link = bodyRows()[0].querySelector('td:first-child a') as HTMLAnchorElement;
    expect(link.textContent?.trim()).toBe('Ada Lovelace');
    expect(link.getAttribute('href')).toBe('/users?query=Ada%20Lovelace');
  });

  it('shows the other buttons of a row and runs them with the row', async () => {
    const run = vi.fn();
    host.actions.set([{ icon: 'lucideWrench', label: (row) => `Maintenance de ${row.name}`, run }]);
    host.rows.set([{ name: 'Ada', age: 36 }]);
    await fixture.whenStable();

    expect(el().querySelector('th .sr-only')?.textContent).toBe('Actions');
    el().querySelector<HTMLButtonElement>('button[aria-label="Maintenance de Ada"]')?.click();

    expect(run).toHaveBeenCalledWith({ name: 'Ada', age: 36 });
  });
});
