import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HojaCalificacionesPage } from './hoja-calificaciones.page';

describe('HojaCalificacionesPage', () => {
  let component: HojaCalificacionesPage;
  let fixture: ComponentFixture<HojaCalificacionesPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(HojaCalificacionesPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
