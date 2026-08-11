import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButton,
  IonButtons,
  IonIcon,
  IonSearchbar,
  IonSelect,
  IonSelectOption,
  IonItem,
  IonLabel,
  IonBadge,
  IonSpinner,
  IonText,
  ModalController,
  AlertController
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { DirectoresService, Director } from '../servicios/directores';
import { FormularioDirectorComponent } from './formulario-director/formulario-director.component';
import { addIcons } from 'ionicons';
import { addOutline, createOutline, arrowBackOutline } from 'ionicons/icons';

@Component({
  selector: 'app-directores',
  templateUrl: './directores.page.html',
  styleUrls: ['./directores.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButton,
    IonButtons,
    IonIcon,
    IonSearchbar,
    IonSelect,
    IonSelectOption,
    IonItem,
    IonLabel,
    IonBadge,
    IonSpinner,
    IonText
  ]
})
export class DirectoresPage implements OnInit {

  directores: Director[] = [];
  busqueda = '';
  filtroEstado = '';

  cargando = false;
  error = '';

  constructor(
    private directoresService: DirectoresService,
    private router: Router,
    private modalCtrl: ModalController,
    private alertCtrl: AlertController
  ) {
    addIcons({ addOutline, createOutline, arrowBackOutline });
  }

  ngOnInit() {
    this.cargarDirectores();
  }

  cargarDirectores() {
    this.cargando = true;
    this.error = '';

    this.directoresService.obtenerDirectores({
      estado: this.filtroEstado || undefined,
      buscar: this.busqueda || undefined
    }).subscribe({
      next: (resp) => {
        this.directores = resp;
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar directores:', err);
        this.error = 'No se pudieron cargar los directores.';
        this.cargando = false;
      }
    });
  }

  filtrar() {
    this.cargarDirectores();
  }

  async abrirFormulario(director?: Director) {
    const modal = await this.modalCtrl.create({
      component: FormularioDirectorComponent,
      componentProps: {
        director: director || null
      }
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();

    if (data?.guardado) {
      this.cargarDirectores();

      if (data?.emailSent === false) {
        const alert = await this.alertCtrl.create({
          header: 'Director creado',
          message: 'Se creó correctamente, pero no se pudo enviar el correo con la contraseña temporal (revisa la configuración SMTP).',
          buttons: ['Entendido']
        });
        await alert.present();
      }
    }
  }

  async cambiarEstado(director: Director) {
    if (!director.id_usuario) return;

    const nuevoEstado = director.estado === 'activo' ? 'inactivo' : 'activo';

    const alert = await this.alertCtrl.create({
      header: nuevoEstado === 'inactivo' ? 'Desactivar director' : 'Activar director',
      message: `¿Confirma cambiar el estado de ${director.nombre} ${director.apellido} a "${nuevoEstado}"?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Confirmar',
          handler: () => {
            this.directoresService.cambiarEstado(director.id_usuario!, nuevoEstado).subscribe({
              next: () => this.cargarDirectores(),
              error: (err) => console.error('Error al cambiar estado:', err)
            });
          }
        }
      ]
    });

    await alert.present();
  }

  volver() {
    this.router.navigate(['/dashboard-admin']);
  }

}