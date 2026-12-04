import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MemberLayout } from './member-layout';

@Component({
  imports: [MemberLayout],
  template: `
    <app-member-layout
      title="Mon objectif"
      [subtitle]="subtitle()"
      [backLink]="backLink()"
      backLabel="Mon suivi"
      [button]="button()"
    >
      <p id="content">Contenu</p>
    </app-member-layout>
  `,
})
class Host {
  readonly subtitle = signal('');
  readonly backLink = signal<string | undefined>(undefined);
  readonly button = signal('');
}

describe('MemberLayout', () => {
  let fixture: ComponentFixture<Host>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Host],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Host);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('should display the title and the page content', () => {
    expect(element.querySelector('h1')?.textContent).toContain('Mon objectif');
    expect(element.querySelector('#content')?.textContent).toContain('Contenu');
  });

  it('should hide the subtitle and the back link by default', () => {
    expect(element.querySelector('h1 + p')).toBeNull();
    expect(element.querySelector('a.self-start')).toBeNull();
  });

  it('should display the subtitle and the back link when provided', async () => {
    fixture.componentInstance.subtitle.set('Novembre 2026');
    fixture.componentInstance.backLink.set('/suivi');
    await fixture.whenStable();

    expect(element.querySelector('h1 + p')?.textContent).toContain('Novembre 2026');
    const link = element.querySelector('a.self-start');
    expect(link?.textContent).toContain('Mon suivi');
    expect(link?.getAttribute('href')).toBe('/suivi');
  });

  it('should pass the button label to the header', async () => {
    fixture.componentInstance.button.set('Modifier');
    await fixture.whenStable();

    expect(element.querySelector('app-container-header button')?.textContent).toContain('Modifier');
  });
});
