import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { UserTag } from './user-tag';

describe('UserTag', () => {
  let fixture: ComponentFixture<UserTag>;
  const text = () =>
    (fixture.nativeElement as HTMLElement).textContent?.replace(/\s+/g, ' ').trim();
  const circle = (): HTMLElement => fixture.nativeElement.querySelector('[aria-hidden="true"]');

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserTag],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(UserTag);
    fixture.componentRef.setInput('firstName', 'Jean');
    fixture.componentRef.setInput('lastName', 'Dupont');
    fixture.componentRef.setInput('role', 'Patron');
    await fixture.whenStable();
  });

  it('shows the initials, the full name and the role', () => {
    expect(circle().textContent?.trim()).toBe('JD');
    expect(text()).toContain('Jean Dupont');
    expect(text()).toContain('Patron');
  });

  it('links to the profile page', () => {
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('a');

    expect(link.getAttribute('href')).toBe('/profile');
  });

  it('hides the role when showRole is false', async () => {
    fixture.componentRef.setInput('showRole', false);
    await fixture.whenStable();

    expect(text()).not.toContain('Patron');
  });

  it('keeps the name for screen readers only when showName is false', async () => {
    fixture.componentRef.setInput('showName', false);
    await fixture.whenStable();

    const srOnly: HTMLElement = fixture.nativeElement.querySelector('.sr-only');
    expect(srOnly.textContent?.trim()).toBe('Jean Dupont');
    expect(fixture.nativeElement.querySelector('.font-bold.text-white')).toBeNull();
  });

  it('uses the medium size by default and supports a small size', async () => {
    expect(circle().classList).toContain('size-[48px]');

    fixture.componentRef.setInput('size', 'small');
    await fixture.whenStable();

    expect(circle().classList).toContain('size-[32px]');
  });

  it('applies the initials color', async () => {
    fixture.componentRef.setInput('initialsColor', 'rgb(255, 0, 0)');
    await fixture.whenStable();

    expect(circle().style.color).toBe('rgb(255, 0, 0)');
  });
});
