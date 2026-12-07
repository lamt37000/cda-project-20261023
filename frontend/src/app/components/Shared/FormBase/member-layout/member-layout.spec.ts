import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { MemberLayout } from './member-layout';

@Component({
  template: '<p id="page">Contenu de la page</p>',
})
class FakePage {}

describe('MemberLayout', () => {
  describe('inside the router', () => {
    let harness: RouterTestingHarness;

    beforeEach(async () => {
      TestBed.configureTestingModule({
        providers: [
          provideRouter([
            { path: '', component: MemberLayout, children: [{ path: '', component: FakePage }] },
          ]),
        ],
      });

      harness = await RouterTestingHarness.create();
      await harness.navigateByUrl('/');
    });

    it('should display the sidebar', () => {
      expect(harness.routeNativeElement?.querySelector('app-sidebar')).not.toBeNull();
    });

    it('should display the child page inside <main>', () => {
      expect(harness.routeNativeElement?.querySelector('main #page')?.textContent).toContain(
        'Contenu de la page',
      );
    });
  });
});
