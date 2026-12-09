import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DashboardAdminPage } from './dashboard-admin.page';

describe('DashboardAdminPage', () => {
  let component: DashboardAdminPage;
  let fixture: ComponentFixture<DashboardAdminPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardAdminPage]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DashboardAdminPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the admin dashboard icons with Ionic names', () => {
    const icons = Array.from(fixture.nativeElement.querySelectorAll('ion-icon') as NodeListOf<Element>)
      .map((icon: Element) => icon.getAttribute('name'));

    expect(icons).toContain('notifications-outline');
    expect(icons).toContain('document-text-outline');
    expect(icons).toContain('stats-chart-outline');
  });
});
