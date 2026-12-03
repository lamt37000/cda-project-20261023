import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Dasbord } from './dashbord';

describe('Dasbord', () => {
  let component: Dasbord;
  let fixture: ComponentFixture<Dasbord>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dasbord],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Dasbord);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
