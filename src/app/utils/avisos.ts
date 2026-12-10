import { NotificacionTiempoReal } from '../servicios/websocket';

interface CreadorDeAvisos {
  create(opciones: { message: string; duration: number; color: string; position: 'top' }): Promise<{ present(): Promise<void> }>;
}

/** Aviso emergente de los paneles de inicio cuando llega una notificación en tiempo real. */
export const mostrarAvisoNotificacion = async (toastCtrl: CreadorDeAvisos, noti: NotificacionTiempoReal): Promise<void> => {
  const toast = await toastCtrl.create({
    message: `🔔 ${noti.titulo}`,
    duration: 4000,
    color: noti.prioridad === 'critica' ? 'danger' : 'warning',
    position: 'top',
  });
  await toast.present();
};
