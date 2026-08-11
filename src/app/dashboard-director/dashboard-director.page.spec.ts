import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DashboardDirectorPage } from './dashboard-director.page';

describe('DashboardDirectorPage', () => {
  let component: DashboardDirectorPage;
  let fixture: ComponentFixture<DashboardDirectorPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(DashboardDirectorPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
