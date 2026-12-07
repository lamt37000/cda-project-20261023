import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DataTable, DataTableColumn } from './data-table';

type Row = { name: string; age: number };

const COLUMNS: DataTableColumn<Row>[] = [
  { accessorKey: 'name', header: 'Nom' },
  { accessorKey: 'age', header: 'Âge' },
];

@Component({
  imports: [DataTable],
  template: `<app-data-table
    caption="Test"
    [data]="rows()"
    [columns]="columns"
    [pageSizes]="[10]"
    emptyMessage="Rien à afficher."
  />`,
})
class Host {
  readonly columns = COLUMNS;
  readonly rows = signal<Row[]>([]);
}

describe('DataTable', () => {
  afterEach(() => vi.unstubAllGlobals());

  let fixture: ComponentFixture<Host>;
  let host: Host;

  const el = (): HTMLElement => fixture.nativeElement;
  const bodyRows = (): HTMLElement[] => Array.from(el().querySelectorAll('tbody tr'));

  beforeEach(async () => {
    // jsdom does not implement ResizeObserver, used by the Spartan page-size select.
    vi.stubGlobal(
      'ResizeObserver',
      vi.fn(function () {
        return { observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn() };
      }),
    );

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

    const next = el().querySelector<HTMLElement>(
      'hlm-pagination-next button, hlm-pagination-next a',
    );
    next?.click();
    await fixture.whenStable();

    expect(bodyRows()[0].textContent).toContain('P10');
  });
});
