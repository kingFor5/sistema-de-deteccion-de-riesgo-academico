import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DashboardKpisPage } from './dashboard-kpis.page';

describe('DashboardKpisPage', () => {
  let component: DashboardKpisPage;
  let fixture: ComponentFixture<DashboardKpisPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(DashboardKpisPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
