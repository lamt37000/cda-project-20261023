import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SessionCalendar } from './session-calendar';

describe('SessionCalendar', () => {
  let fixture: ComponentFixture<SessionCalendar>;

  const title = (): string =>
    (fixture.nativeElement as HTMLElement).querySelector('h2')?.textContent?.trim() ?? '';

  const click = async (label: string): Promise<void> => {
    const buttons = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')];
    buttons
      .find(
        (button) =>
          button.getAttribute('aria-label') === label || button.textContent?.trim() === label,
      )
      ?.click();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    // Thursday 10 December 2026, 14:00
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 10, 14) });
    await TestBed.configureTestingModule({
      imports: [SessionCalendar],
    }).compileComponents();

    fixture = TestBed.createComponent(SessionCalendar);
    await fixture.whenStable();
  });

  afterEach(() => vi.useRealTimers());

  it('shows the 3 days from today', () => {
    expect(title()).toBe('Du jeu. 10 au sam. 12 décembre');
  });

  it('shows one column per day, today marked', () => {
    const days = [...(fixture.nativeElement as HTMLElement).querySelectorAll('h3 .sr-only')].map(
      (day) => day.textContent?.trim(),
    );

    expect(days).toEqual([
      "jeudi 10 décembre, aujourd'hui",
      'vendredi 11 décembre',
      'samedi 12 décembre',
    ]);
  });

  it('moves 3 days forward and back, then back to today', async () => {
    await click('Jours suivants');
    expect(title()).toBe('Du dim. 13 au mar. 15 décembre');

    await click('Jours précédents');
    await click('Jours précédents');
    expect(title()).toBe('Du lun. 7 au mer. 9 décembre');

    await click("Aujourd'hui");
    expect(title()).toBe('Du jeu. 10 au sam. 12 décembre');
  });
});
