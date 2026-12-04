import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ContainerHeader } from './container-header';

describe('ContainerHeader', () => {
  let component: ContainerHeader;
  let fixture: ComponentFixture<ContainerHeader>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContainerHeader],
    }).compileComponents();

    fixture = TestBed.createComponent(ContainerHeader);
    fixture.componentRef.setInput('title', '');
    fixture.componentRef.setInput('text', '');
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should hide the text and the button by default', () => {
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('p')).toBeNull();
    expect(element.querySelector('button')).toBeNull();
  });

  it('should display the title, the text and the button', async () => {
    fixture.componentRef.setInput('title', 'Mon suivi');
    fixture.componentRef.setInput('text', 'Novembre 2026');
    fixture.componentRef.setInput('button', 'Modifier');
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toContain('Mon suivi');
    expect(element.querySelector('p')?.textContent).toContain('Novembre 2026');
    expect(element.querySelector('button')?.textContent).toContain('Modifier');
  });
});
