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
import { DocentesService, Docente } from '../servicios/docentes';
import { FormularioDocenteComponent } from './formulario-docente/formulario-docente.component';
import { MateriasDocenteComponent } from './materias-docente/materias-docente.component';
import { addIcons } from 'ionicons';
import { addOutline, createOutline, bookOutline, arrowBackOutline, mailOutline } from 'ionicons/icons';

@Component({
  selector: 'app-docentes',
  templateUrl: './docentes.page.html',
  styleUrls: ['./docentes.page.scss'],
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
export class DocentesPage implements OnInit {

  docentes: Docente[] = [];
  busqueda = '';
  filtroEstado = '';

  cargando = false;
  error = '';

  constructor(
    private docentesService: DocentesService,
    private router: Router,
    private modalCtrl: ModalController,
    private alertCtrl: AlertController
  ) {
    addIcons({ addOutline, createOutline, bookOutline, arrowBackOutline, mailOutline });
  }

  ngOnInit() {
    this.cargarDocentes();
  }

  cargarDocentes() {
    this.cargando = true;
    this.error = '';

    this.docentesService.obtenerDocentes({
      estado: this.filtroEstado || undefined,
      buscar: this.busqueda || undefined
    }).subscribe({
      next: (resp) => {
        this.docentes = resp;
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar docentes:', err);
        this.error = 'No se pudieron cargar los docentes.';
        this.cargando = false;
      }
    });
  }

  filtrar() {
    this.cargarDocentes();
  }

  async abrirFormulario(docente?: Docente) {
    const modal = await this.modalCtrl.create({
      component: FormularioDocenteComponent,
      componentProps: {
        docente: docente || null
      }
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();

    if (data?.guardado) {
      this.cargarDocentes();

      if (data?.emailSent === false) {
        const alert = await this.alertCtrl.create({
          header: 'Docente creado',
          message: 'El docente se creó correctamente, pero no se pudo enviar el correo con la contraseña temporal (revisa la configuración SMTP).',
          buttons: ['Entendido']
        });
        await alert.present();
      }
    }
  }

  async abrirMaterias(docente: Docente) {
    const modal = await this.modalCtrl.create({
      component: MateriasDocenteComponent,
      componentProps: {
        docente
      }
    });

    await modal.present();
    await modal.onWillDismiss();

    this.cargarDocentes();
  }

  async cambiarEstado(docente: Docente) {
    if (!docente.id_docente) return;

    const nuevoEstado = docente.estado === 'activo' ? 'inactivo' : 'activo';

    const alert = await this.alertCtrl.create({
      header: nuevoEstado === 'inactivo' ? 'Desactivar docente' : 'Activar docente',
      message: `¿Confirma cambiar el estado de ${docente.nombre} ${docente.apellido} a "${nuevoEstado}"?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Confirmar',
          handler: () => {
            this.docentesService.cambiarEstado(docente.id_docente!, nuevoEstado).subscribe({
              next: () => this.cargarDocentes(),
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