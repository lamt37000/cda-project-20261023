import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DataTable, DataTableColumn } from './data-table';

type Row = { name: string; age: number };

const tone = (value: string): 'success' | 'danger' => (value === '36' ? 'success' : 'danger');

const COLUMNS: DataTableColumn<Row>[] = [
  { accessorKey: 'name', header: 'Nom' },
  { accessorKey: 'age', header: 'Âge', style: { tone: (value) => tone(value) } },
];

@Component({
  imports: [DataTable],
  template: `<app-data-table
    caption="Test"
    [data]="rows()"
    [columns]="columns"
    [pageSize]="10"
    emptyMessage="Rien à afficher."
    [editLabel]="editLabel()"
    (edit)="edited.set($event)"
  />`,
})
class Host {
  readonly columns = COLUMNS;
  readonly rows = signal<Row[]>([]);
  readonly editLabel = signal<((row: Row) => string) | undefined>(undefined);
  readonly edited = signal<Row | undefined>(undefined);
}

describe('DataTable', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;

  const el = (): HTMLElement => fixture.nativeElement;
  const bodyRows = (): HTMLElement[] => Array.from(el().querySelectorAll('tbody tr'));

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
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
    expect(headers).toEqual(['Nom', 'Âge']);
    expect(bodyRows().length).toBe(2);
    expect(bodyRows()[0].textContent).toContain('Ada');
  });

  it('shows the empty message when there is no data', async () => {
    await fixture.whenStable();

    expect(bodyRows().length).toBe(1);
    expect(bodyRows()[0].textContent).toContain('Rien à afficher.');
  });

  it('splits the rows across pages', async () => {
    host.rows.set(Array.from({ length: 25 }, (_, i) => ({ name: `P${i}`, age: i })));
    await fixture.whenStable();
    expect(bodyRows().length).toBe(10);

    el().querySelector<HTMLElement>('button[aria-label="Page suivante"]')?.click();
    await fixture.whenStable();

    expect(bodyRows()[0].textContent).toContain('P10');
  });

  it('shows a badge when the column has a tone', async () => {
    host.rows.set([{ name: 'Ada', age: 36 }]);
    await fixture.whenStable();

    const badge = bodyRows()[0].querySelector('td:nth-child(2) span');
    expect(badge?.textContent?.trim()).toBe('36');
    expect(badge?.className).toContain('text-success');
  });

  it('hides the pagination when everything fits on one page', async () => {
    host.rows.set([{ name: 'Ada', age: 36 }]);
    await fixture.whenStable();

    expect(el().querySelector('nav')).toBeNull();
  });

  it('marks the current page', async () => {
    host.rows.set(Array.from({ length: 25 }, (_, i) => ({ name: `P${i}`, age: i })));
    await fixture.whenStable();

    expect(el().querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('1');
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
});
