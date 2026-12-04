import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HomePage } from './home-page';

describe('HomePage', () => {
  let component: HomePage;
  let fixture: ComponentFixture<HomePage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(HomePage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display the title and the two cards', () => {
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toContain('Bonjour !');

    const titles = Array.from(element.querySelectorAll('app-container-card h2'), (title) =>
      title.textContent?.trim(),
    );
    expect(titles).toEqual(['Prochaine séance', 'Mon abonnement']);
  });

  it('should display the badge next to the title', () => {
    const element = fixture.nativeElement as HTMLElement;
    const badges = element.querySelectorAll('[hlmCardAction] [cardAction]');
    expect(badges.length).toBe(1);
    expect(badges[0].textContent).toContain('Confirmée');
  });
});
