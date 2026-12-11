import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SubscriptionService } from '../../../services/data/subscription/subscription.service';
import { Landing } from './landing';

describe('Landing', () => {
  let fixture: ComponentFixture<Landing>;
  let element: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [Landing],
      providers: [
        provideRouter([]),
        {
          provide: SubscriptionService,
          useValue: {
            search: vi.fn(async () => ({ items: [], total: 0 })),
            getById: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
          },
        },
      ],
    });
    fixture = TestBed.createComponent(Landing);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('has a single main title', () => {
    const titles = element.querySelectorAll('h1');
    expect(titles).toHaveLength(1);
    expect(titles[0].textContent).toContain('Kinetik');
  });

  it('starts with a skip link to the main content', () => {
    const skipLink = element.querySelector('a');
    expect(skipLink?.getAttribute('href')).toBe('#contenu');
    expect(element.querySelector('main')?.id).toBe('contenu');
  });

  it('links each menu entry to a section of the page', () => {
    const anchors = Array.from(
      element.querySelectorAll<HTMLAnchorElement>('nav a[href^="#"]'),
      (link) => link.getAttribute('href')!.slice(1),
    );
    expect(anchors).toEqual(['la-salle', 'formules', 'contact']);
    anchors.forEach((id) => expect(element.querySelector(`#${id}`)).not.toBeNull());
  });

  it('lets the visitor sign in from the header and the footer', () => {
    const signInLinks = element.querySelectorAll('a[href="/sign-in"]');
    expect(signInLinks.length).toBeGreaterThanOrEqual(2);
  });

  it('loads the hero photo first, as a decorative image', () => {
    const hero = element.querySelector<HTMLImageElement>('section img');
    expect(hero?.getAttribute('src')).toContain('images/landing/hero.webp');
    expect(hero?.alt).toBe('');
    expect(hero?.getAttribute('fetchpriority')).toBe('high');
  });

  it('says the contact details are coming while the gym has not given them', () => {
    const details = Array.from(element.querySelectorAll('#contact dd'), (dd) =>
      dd.textContent?.trim(),
    );
    expect(details).toEqual(['À venir', 'À venir', 'À venir']);
  });

  it('shows the gallery and the plans', () => {
    expect(element.querySelector('app-gym-gallery')).not.toBeNull();
    expect(element.querySelector('#formules app-subscription-plans')).not.toBeNull();
  });
});
