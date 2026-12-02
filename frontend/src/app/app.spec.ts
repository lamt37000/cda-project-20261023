import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render spartan buttons', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
    expect(buttons.length).toBe(7);
    expect(buttons[0].getAttribute('data-slot')).toBe('button');
    expect(buttons[0].className).toContain('bg-primary');
  });

  it('should count clicks on the primary button', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    compiled.querySelector('button')?.click();
    await fixture.whenStable();
    expect(compiled.querySelector('p')?.textContent).toContain('Clics : 1');
  });
});
