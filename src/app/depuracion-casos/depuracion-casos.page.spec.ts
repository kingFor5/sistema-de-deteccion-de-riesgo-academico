import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DepuracionCasosPage } from './depuracion-casos.page';

describe('DepuracionCasosPage', () => {
  let component: DepuracionCasosPage;
  let fixture: ComponentFixture<DepuracionCasosPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(DepuracionCasosPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
