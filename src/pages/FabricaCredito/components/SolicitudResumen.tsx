import { Grid, Link } from '@mui/material';
import type { SolicitudFcr } from '../models/fabricaCredito.models';
import { etiqueta, fechaCorta, fechaHora, moneda } from '../configs/formatos';
import { Campo, Seccion } from './Comunes';

interface Props {
  solicitud: SolicitudFcr;
  titulo?: string;
}

/**
 * Datos de la solicitud web del cliente. Reemplaza a las hojas "3. SC CLIENTE" y "3.1. SC CODEUDOR".
 * La declaración / aceptación de términos (hoja 3.2) se gestiona en su propia pantalla.
 */
const SolicitudResumen = ({ solicitud: s, titulo = 'Solicitud de crédito' }: Props) => (
  <>
    <Seccion titulo={`${titulo} · ${s.numeroSolicitud}`}>
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={3}><Campo etiqueta="Fecha de solicitud" valor={fechaHora(s.fechaSolicitud)} /></Grid>
        <Grid item xs={12} sm={6} md={3}><Campo etiqueta="Estado" valor={etiqueta(s.estado)} /></Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Campo etiqueta="Aceptó términos" valor={s.aceptaTerminos ? `Sí · ${fechaHora(s.fechaAceptaTerminos)}` : 'No'} />
        </Grid>
      </Grid>
    </Seccion>

    <Seccion titulo="B. Datos personales">
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={3}><Campo etiqueta="Cédula" valor={s.cedula} /></Grid>
        <Grid item xs={12} sm={6} md={5}><Campo etiqueta="Nombres y apellidos" valor={s.nombresApellidos} /></Grid>
        <Grid item xs={12} sm={6} md={2}><Campo etiqueta="Fecha de nacimiento" valor={fechaCorta(s.fechaNacimiento)} /></Grid>
        <Grid item xs={12} sm={6} md={2}><Campo etiqueta="Edad" valor={s.edad ? `${s.edad} años` : null} /></Grid>
        <Grid item xs={12} sm={6} md={3}><Campo etiqueta="Género" valor={s.genero === 'M' ? 'Masculino' : s.genero === 'F' ? 'Femenino' : s.genero} /></Grid>
        <Grid item xs={12} sm={6} md={3}><Campo etiqueta="Estado civil" valor={etiqueta(s.estadoCivil)} /></Grid>
        <Grid item xs={12} sm={6} md={3}><Campo etiqueta="Cargas familiares" valor={s.cargasFamiliares} /></Grid>
        <Grid item xs={12} sm={6} md={3}><Campo etiqueta="Nivel de estudio" valor={etiqueta(s.nivelEstudio)} /></Grid>
      </Grid>
    </Seccion>

    <Seccion titulo="D. Domicilio y contacto">
      <Grid container spacing={2}>
        <Grid item xs={12} md={6}><Campo etiqueta="Dirección" valor={s.direccion} /></Grid>
        <Grid item xs={12} sm={6} md={3}><Campo etiqueta="Provincia" valor={s.provincia} /></Grid>
        <Grid item xs={12} sm={6} md={3}><Campo etiqueta="Cantón" valor={s.canton} /></Grid>
        <Grid item xs={12} md={6}><Campo etiqueta="Referencia de ubicación" valor={s.referenciaUbicacion} /></Grid>
        <Grid item xs={12} md={6}>
          <Campo
            etiqueta="Ubicación"
            valor={s.ubicacionUrl ? <Link href={s.ubicacionUrl} target="_blank" rel="noopener">Ver en el mapa</Link> : null}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}><Campo etiqueta="Celular" valor={s.celular} /></Grid>
        <Grid item xs={12} sm={6} md={3}><Campo etiqueta="Correo" valor={s.email} /></Grid>
        <Grid item xs={12} sm={6} md={3}><Campo etiqueta="Tipo de vivienda" valor={etiqueta(s.tipoVivienda)} /></Grid>
        <Grid item xs={12} sm={6} md={3}><Campo etiqueta="Tiempo de residencia" valor={s.tiempoResidencia} /></Grid>
      </Grid>
    </Seccion>

    <Seccion titulo="B.3 Situación laboral e ingresos">
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={3}><Campo etiqueta="Origen de ingresos" valor={etiqueta(s.origenIngreso)} /></Grid>
        <Grid item xs={12} sm={6} md={3}><Campo etiqueta="Empresa / negocio" valor={s.empresaTrabajo} /></Grid>
        <Grid item xs={12} sm={6} md={3}><Campo etiqueta="Actividad económica" valor={s.actividadEconomica} /></Grid>
        <Grid item xs={12} sm={6} md={3}><Campo etiqueta="Cargo" valor={s.cargo} /></Grid>
        <Grid item xs={12} md={6}><Campo etiqueta="Dirección del trabajo" valor={s.direccionTrabajo} /></Grid>
        <Grid item xs={12} sm={6} md={3}><Campo etiqueta="Tiempo laborando" valor={s.tiempoLaborando} /></Grid>
        <Grid item xs={12} sm={6} md={3}><Campo etiqueta="Ingreso mensual" valor={moneda(s.salarioMensual)} /></Grid>
      </Grid>
    </Seccion>
  </>
);

export default SolicitudResumen;
