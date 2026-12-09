import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PageActivitiesView } from './page-activities-view';

describe('PageActivitiesView', () => {
  let component: PageActivitiesView;
  let fixture: ComponentFixture<PageActivitiesView>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PageActivitiesView],
    }).compileComponents();

    fixture = TestBed.createComponent(PageActivitiesView);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display the page header', () => {
    expect(element.querySelector('app-container-header')).toBeTruthy();
  });

  it('should display three stat cards', () => {
    const cards = element.querySelectorAll('app-stat-card');
    expect(cards.length).toBe(3);
  });

  it('should display the weekly chart', () => {
    expect(element.querySelector('app-chart-card')).toBeTruthy();
  });

  it('should display the activity table', () => {
    expect(element.querySelector('app-activity-table')).toBeTruthy();
  });

  it('should display the goal card in the sidebar', () => {
    expect(element.querySelector('aside app-goal-sidebar')).toBeTruthy();
  });
});
