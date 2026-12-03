import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { NotFound } from './not-found';

describe('NotFound', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', component: NotFound }])],
    });
    harness = await RouterTestingHarness.create();
  });

  it('should create', async () => {
    const component = await harness.navigateByUrl('/unknown', NotFound);
    expect(component).toBeTruthy();
  });

  it('should show the title and the requested url', async () => {
    await harness.navigateByUrl('/unknown/page');
    const element = harness.routeNativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toContain('Page introuvable');
    expect(element.querySelector('code')?.textContent).toBe('/unknown/page');
  });

  it('should link back to the home page', async () => {
    await harness.navigateByUrl('/unknown');
    const link = (harness.routeNativeElement as HTMLElement).querySelector('a');
    expect(link?.getAttribute('href')).toBe('/');
    expect(link?.getAttribute('data-slot')).toBe('button');
    expect(TestBed.inject(Router).url).toBe('/unknown');
  });
});
