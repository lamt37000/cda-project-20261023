import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ContainerCard } from './container-card';

describe('ContainerCard', () => {
  let component: ContainerCard;
  let fixture: ComponentFixture<ContainerCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContainerCard],
    }).compileComponents();

    fixture = TestBed.createComponent(ContainerCard);
    fixture.componentRef.setInput('titre', '');
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display the title and the text only when provided', async () => {
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h2')).toBeNull();
    expect(element.querySelector('p')).toBeNull();

    fixture.componentRef.setInput('titre', 'Mon abonnement');
    fixture.componentRef.setInput('text', 'Mensuel');
    await fixture.whenStable();

    expect(element.querySelector('h2')?.textContent).toContain('Mon abonnement');
    expect(element.querySelector('p')?.textContent).toContain('Mensuel');
  });

  it('should use the Spartan card and mark it as dark only when asked', async () => {
    const card = (fixture.nativeElement as HTMLElement).querySelector('[data-slot="card"]');
    expect(card).not.toBeNull();
    expect(card?.hasAttribute('data-dark')).toBe(false);

    fixture.componentRef.setInput('dark', true);
    await fixture.whenStable();

    expect(card?.hasAttribute('data-dark')).toBe(true);
  });
});
