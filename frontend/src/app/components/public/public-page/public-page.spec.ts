import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PublicPage } from './public-page';

@Component({
  imports: [PublicPage],
  template: `<app-public-page><p id="content">Contenu</p></app-public-page>`,
})
class Host {}

describe('PublicPage', () => {
  it('shows a link back home and the projected content in the main region', async () => {
    TestBed.configureTestingModule({ imports: [Host], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;

    const home = element.querySelector('header a');
    expect(home?.getAttribute('href')).toBe('/');
    expect(home?.getAttribute('aria-label')).toBe('Kinetik, retour à l’accueil');
    expect(element.querySelector('main #content')).not.toBeNull();
    const plans = element.querySelectorAll('header a')[1];
    expect(plans.textContent?.trim()).toBe('Voir les formules');
    expect(plans.getAttribute('href')).toBe('/#formules');
    expect(element.querySelector('main > div')?.className).toContain('max-w-lg');
  });
});
