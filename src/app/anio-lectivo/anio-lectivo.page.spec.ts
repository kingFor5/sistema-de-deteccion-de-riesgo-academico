import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AnioLectivoPage } from './anio-lectivo.page';

describe('AnioLectivoPage', () => {
  let component: AnioLectivoPage;
  let fixture: ComponentFixture<AnioLectivoPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(AnioLectivoPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
