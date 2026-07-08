import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RiesgoPage } from './riesgo.page';

describe('RiesgoPage', () => {
  let component: RiesgoPage;
  let fixture: ComponentFixture<RiesgoPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(RiesgoPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
