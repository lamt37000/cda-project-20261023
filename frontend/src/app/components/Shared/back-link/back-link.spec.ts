import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { BackLink } from './back-link';

@Component({
  imports: [BackLink],
  template: '<app-back-link />',
})
class DefaultBackLinkPage {}

@Component({
  imports: [BackLink],
  template: `<app-back-link link="/suivi" label="Mon suivi" />`,
})
class CustomBackLinkPage {}

describe('BackLink', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'reservations/details', component: DefaultBackLinkPage },
          { path: 'custom', component: CustomBackLinkPage },
        ]),
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  it('should link to the parent page with the default label', async () => {
    await harness.navigateByUrl('/reservations/details');
    const link = harness.routeNativeElement?.querySelector('a');

    expect(link?.getAttribute('href')).toBe('/reservations');
    expect(link?.textContent).toContain('Retour');
  });

  it('should use the given link and label', async () => {
    await harness.navigateByUrl('/custom');
    const link = harness.routeNativeElement?.querySelector('a');

    expect(link?.getAttribute('href')).toBe('/suivi');
    expect(link?.textContent).toContain('Mon suivi');
  });

  it('should hide the arrow from assistive technologies', async () => {
    await harness.navigateByUrl('/custom');
    const arrow = harness.routeNativeElement?.querySelector('a span');

    expect(arrow?.getAttribute('aria-hidden')).toBe('true');
  });
});
