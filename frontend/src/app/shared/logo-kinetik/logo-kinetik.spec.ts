import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LogoKinetik } from './logo-kinetik';

describe('LogoKinetik', () => {
  let component: LogoKinetik;
  let fixture: ComponentFixture<LogoKinetik>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LogoKinetik],
    }).compileComponents();

    fixture = TestBed.createComponent(LogoKinetik);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
