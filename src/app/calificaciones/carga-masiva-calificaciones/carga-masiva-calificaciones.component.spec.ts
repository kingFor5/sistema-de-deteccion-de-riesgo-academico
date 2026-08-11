import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';

import { CargaMasivaCalificacionesComponent } from './carga-masiva-calificaciones.component';

describe('CargaMasivaCalificacionesComponent', () => {
  let component: CargaMasivaCalificacionesComponent;
  let fixture: ComponentFixture<CargaMasivaCalificacionesComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ CargaMasivaCalificacionesComponent ],
      imports: [IonicModule.forRoot()]
    }).compileComponents();

    fixture = TestBed.createComponent(CargaMasivaCalificacionesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
