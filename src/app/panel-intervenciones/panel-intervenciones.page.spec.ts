import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PanelIntervencionesPage } from './panel-intervenciones.page';

describe('PanelIntervencionesPage', () => {
  let component: PanelIntervencionesPage;
  let fixture: ComponentFixture<PanelIntervencionesPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(PanelIntervencionesPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
