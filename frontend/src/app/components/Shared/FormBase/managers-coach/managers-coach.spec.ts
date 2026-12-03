import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ManagersCoach } from './managers-coach';

describe('ManagersCoach', () => {
  let component: ManagersCoach;
  let fixture: ComponentFixture<ManagersCoach>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ManagersCoach],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ManagersCoach);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
