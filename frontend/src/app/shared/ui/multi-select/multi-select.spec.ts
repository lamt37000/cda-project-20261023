import { OverlayContainer } from '@angular/cdk/overlay';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MultiSelect } from './multi-select';

/** Page using the multi-select, like the courses page does. */
@Component({
  imports: [MultiSelect],
  template: `
    <app-multi-select
      inputId="types"
      label="Filtrer par type"
      placeholder="Tous les types"
      [options]="options"
      [optionClass]="optionClass"
      [(value)]="selected"
    />
  `,
})
class HostPage {
  readonly options = ['Cardio', 'Yoga', 'Zumba'];
  readonly optionClass = (option: string) => (option === 'Cardio' ? 'bg-orange-100' : 'bg-muted');
  readonly selected = signal<string[]>([]);
}

describe('MultiSelect', () => {
  let fixture: ComponentFixture<HostPage>;

  beforeEach(async () => {
    // jsdom (the test browser) lacks two browser features used by the drop-down list:
    // scrolling to the highlighted option, and watching the size of the field.
    Element.prototype.scrollIntoView = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn();
        unobserve = vi.fn();
        disconnect = vi.fn();
      },
    );
    fixture = TestBed.createComponent(HostPage);
    await fixture.whenStable();
  });

  afterEach(() => vi.unstubAllGlobals());

  function input(): HTMLInputElement {
    return fixture.nativeElement.querySelector('#types');
  }

  function chipTexts(): string[] {
    return Array.from(
      fixture.nativeElement.querySelectorAll('hlm-combobox-chip'),
      (chip: Element) => (chip.textContent ?? '').trim(),
    );
  }

  /** Opens the list (shown in an overlay at the end of the page) and clicks an option. */
  async function choose(option: string): Promise<void> {
    // The list stays open after a choice: click the field only when it is closed.
    if (input().getAttribute('aria-expanded') !== 'true') {
      input().click();
      await fixture.whenStable();
    }
    const item = Array.from(document.querySelectorAll('hlm-combobox-item')).find(
      (element) => element.textContent?.trim() === option,
    ) as HTMLElement;
    item.click();
    await fixture.whenStable();
  }

  it('links the search field to its label and shows the placeholder', () => {
    expect(input().labels?.[0].textContent).toBe('Filtrer par type');
    expect(input().placeholder).toBe('Tous les types');
    expect(chipTexts()).toEqual([]);
  });

  it('adds the chosen options to the value', async () => {
    await choose('Cardio');
    await choose('Zumba');

    expect(fixture.componentInstance.selected()).toEqual(['Cardio', 'Zumba']);
    expect(chipTexts()).toEqual(['Cardio', 'Zumba']);
    expect(input().placeholder).toBe('');
  });

  it('colors each chip with its option class', async () => {
    fixture.componentInstance.selected.set(['Cardio']);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('hlm-combobox-chip').className).toContain(
      'bg-orange-100',
    );
  });

  it('opens the list on the mouse press, even when the click ends elsewhere', async () => {
    // What happens when another field shows its error message and the form moves down:
    // the mouse is pressed on the search field but released on another element.
    input().dispatchEvent(new Event('pointerdown', { bubbles: true }));
    input().focus();
    fixture.nativeElement.querySelector('app-multi-select').click();
    await fixture.whenStable();

    expect(input().getAttribute('aria-expanded')).toBe('true');
  });

  it('keeps the chosen options when Escape is pressed with the list closed', async () => {
    fixture.componentInstance.selected.set(['Cardio', 'Yoga']);
    await fixture.whenStable();

    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();

    expect(fixture.componentInstance.selected()).toEqual(['Cardio', 'Yoga']);
    expect(chipTexts()).toEqual(['Cardio', 'Yoga']);
  });

  it('removes an option with the ✕ of its chip', async () => {
    fixture.componentInstance.selected.set(['Cardio', 'Yoga']);
    await fixture.whenStable();

    const remove = fixture.nativeElement.querySelector(
      'button[aria-label="Retirer Cardio"]',
    ) as HTMLButtonElement;
    remove.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.selected()).toEqual(['Yoga']);
    expect(chipTexts()).toEqual(['Yoga']);
  });
});

/** The same field in a modal dialog, like the course dialog. */
@Component({
  imports: [MultiSelect],
  template: `
    <dialog open>
      <app-multi-select inputId="types" label="Style" [options]="['Cardio']" />
    </dialog>
  `,
})
class DialogPage {}

describe('MultiSelect in a dialog', () => {
  it('puts the drop-down lists inside the dialog, then gives them back to the page', async () => {
    const fixture = TestBed.createComponent(DialogPage);
    await fixture.whenStable();
    const container = TestBed.inject(OverlayContainer).getContainerElement();

    const input = fixture.nativeElement.querySelector('#types') as HTMLInputElement;
    input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(container.parentElement).toBe(fixture.nativeElement.querySelector('dialog'));

    fixture.destroy();
    expect(container.parentElement).toBe(document.body);
  });
});
