import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ButtonSample } from './button-sample';

describe('ButtonSample', () => {
  let component: ButtonSample;
  let fixture: ComponentFixture<ButtonSample>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ButtonSample],
    }).compileComponents();

    fixture = TestBed.createComponent(ButtonSample);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
