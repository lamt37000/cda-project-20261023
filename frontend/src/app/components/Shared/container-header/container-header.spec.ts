import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ContainerHeader } from './container-header';

describe('ContainerHeader', () => {
  let component: ContainerHeader;
  let fixture: ComponentFixture<ContainerHeader>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContainerHeader],
    }).compileComponents();

    fixture = TestBed.createComponent(ContainerHeader);
    fixture.componentRef.setInput('headerTitle', '');
    fixture.componentRef.setInput('headerSubTitle', '');
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should hide the subtitle and the button by default', () => {
    expect(element.querySelector('p')).toBeNull();
    expect(element.querySelector('button')).toBeNull();
  });

  it('should display the title, the subtitle and the button', async () => {
    fixture.componentRef.setInput('headerTitle', 'Mon suivi');
    fixture.componentRef.setInput('headerSubTitle', 'Novembre 2026');
    fixture.componentRef.setInput('headerButtonLabel', 'Modifier');
    await fixture.whenStable();

    expect(element.querySelector('h1')?.textContent).toContain('Mon suivi');
    expect(element.querySelector('p')?.textContent).toContain('Novembre 2026');
    expect(element.querySelector('button')?.textContent).toContain('Modifier');
  });

  it('should emit headerButtonClick when the button is clicked', async () => {
    fixture.componentRef.setInput('headerButtonLabel', 'Modifier');
    await fixture.whenStable();

    let clicks = 0;
    component.headerButtonClick.subscribe(() => clicks++);
    element.querySelector('button')?.click();

    expect(clicks).toBe(1);
  });

  it('should display the content given by the page', async () => {
    @Component({
      imports: [ContainerHeader],
      template: `<app-container-header headerTitle="Séances"
        ><span>Vue</span></app-container-header
      >`,
    })
    class Host {}

    const host = TestBed.createComponent(Host);
    await host.whenStable();

    expect((host.nativeElement as HTMLElement).querySelector('span')?.textContent).toBe('Vue');
  });
});
