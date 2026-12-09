import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AuditoriaAccesosPage } from './auditoria-accesos.page';

describe('AuditoriaAccesosPage', () => {
  let component: AuditoriaAccesosPage;
  let fixture: ComponentFixture<AuditoriaAccesosPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(AuditoriaAccesosPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
