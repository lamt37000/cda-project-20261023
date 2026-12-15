import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LogoKinetik } from './logo-kinetik';

describe('LogoKinetik', () => {
  let fixture: ComponentFixture<LogoKinetik>;
  const query = (selector: string): Element | null => fixture.nativeElement.querySelector(selector);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LogoKinetik],
    }).compileComponents();

    fixture = TestBed.createComponent(LogoKinetik);
    await fixture.whenStable();
  });

  it('renders the medium size by default', () => {
    expect(query('svg')?.classList).toContain('size-[36px]');
    expect(query('span')?.classList).toContain('text-[21px]');
  });

  it.each([
    ['small', 'size-[25px]', 'text-[15px]'],
    ['large', 'size-[52px]', 'text-[30px]'],
  ])('applies the %s size classes', async (size, iconClass, nameClass) => {
    fixture.componentRef.setInput('size', size);
    await fixture.whenStable();

    expect(query('svg')?.classList).toContain(iconClass);
    expect(query('svg')?.classList).toContain('shrink-0');
    expect(query('span')?.classList).toContain(nameClass);
  });

  it('gives screen readers the whole name, not the visible "INETIK"', () => {
    expect(query('span')?.getAttribute('aria-hidden')).toBe('true');
    expect(query('.sr-only')?.textContent).toBe('Kinetik');
  });

  it('hides the name when showName is false', async () => {
    fixture.componentRef.setInput('showName', false);
    await fixture.whenStable();

    expect(query('span')).toBeNull();
  });
});
