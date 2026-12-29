import { Chip, Grid, Link } from '@mui/material';
import type { Solicitud } from '../models/fabricaCredito.models';
import { fechaCorta, moneda } from '../configs/formatos';
import { Campo, Seccion } from './Comunes';

/** Datos que el cliente llenó en la solicitud web (solo lectura). */
const DatosSolicitud = ({ s }: { s: Solicitud }) => (
  <>
    {console.log(s)}
    <Seccion titulo="Cliente">
      <Grid container spacing={2}>
        <Grid item xs={6} md={3}><Campo etiqueta="Cédula" valor={s.cedula} /></Grid>
        <Grid item xs={6} md={5}><Campo etiqueta="Nombres y apellidos" valor={s.nombresApellidos} /></Grid>
        <Grid item xs={6} md={2}><Campo etiqueta="Nacimiento" valor={`${fechaCorta(s.fechaNacimiento)}${s.edad ? ` (${s.edad} años)` : ''}`} /></Grid>
        <Grid item xs={6} md={2}><Campo etiqueta="Género" valor={s.genero === 'M' ? 'Masculino' : s.genero === 'F' ? 'Femenino' : s.genero} /></Grid>
        <Grid item xs={6} md={3}><Campo etiqueta="Estado civil" valor={s.estadoCivil} /></Grid>
        <Grid item xs={6} md={3}><Campo etiqueta="Cargas familiares" valor={s.cargasFamiliares} /></Grid>
        <Grid item xs={6} md={3}><Campo etiqueta="Nivel de estudios" valor={s.nivelEstudio} /></Grid>
      </Grid>
    </Seccion>
    <Seccion titulo="Domicilio y contacto">
      <Grid container spacing={2}>
        <Grid item xs={12} md={6}><Campo etiqueta="Dirección" valor={s.direccion} /></Grid>
        <Grid item xs={12} md={6}><Campo etiqueta="Referencia" valor={s.referenciaUbicacion} /></Grid>
        <Grid item xs={6} md={3}><Campo etiqueta="Provincia / cantón" valor={`${s.provincia} / ${s.canton}`} /></Grid>
        <Grid item xs={6} md={3}><Campo etiqueta="Celular" valor={s.celular} /></Grid>
        <Grid item xs={6} md={3}><Campo etiqueta="Correo" valor={s.email} /></Grid>
        <Grid item xs={6} md={3}>
          <Campo etiqueta="Ubicación" valor={s.ubicacionUrl ? <Link href={s.ubicacionUrl} target="_blank" rel="noopener">Ver mapa</Link> : null} />
        </Grid>
        <Grid item xs={6} md={3}><Campo etiqueta="Vivienda" valor={s.tipoVivienda} /></Grid>
        <Grid item xs={6} md={3}><Campo etiqueta="Tiempo de residencia" valor={s.tiempoResidencia} /></Grid>
      </Grid>
    </Seccion>
    <Seccion titulo="Trabajo e ingresos">
      <Grid container spacing={2}>
        <Grid item xs={6} md={3}><Campo etiqueta="Origen de ingresos" valor={s.origenIngreso} /></Grid>
        <Grid item xs={6} md={3}><Campo etiqueta="Ingreso mensual" valor={moneda(s.salarioMensual)} /></Grid>
        <Grid item xs={6} md={3}><Campo etiqueta="Empresa / negocio" valor={s.empresaTrabajo} /></Grid>
        <Grid item xs={6} md={3}><Campo etiqueta="Cargo" valor={s.cargo} /></Grid>
        <Grid item xs={6} md={3}><Campo etiqueta="Actividad" valor={s.actividadEconomica} /></Grid>
        <Grid item xs={6} md={3}><Campo etiqueta="Tiempo trabajando" valor={s.tiempoLaborando} /></Grid>
        <Grid item xs={12} md={6}><Campo etiqueta="Dirección del trabajo" valor={s.direccionTrabajo} /></Grid>
      </Grid>
    </Seccion>
    <Seccion titulo="Compra">
      <Grid container spacing={2}>
        <Grid item xs={12} md={4}><Campo etiqueta="Producto" valor={s.producto ?? (s.mProductId ? 'No encontrado en Openbravo' : 'No eligió producto')} /></Grid>
        <Grid item xs={6} md={2}><Campo etiqueta="Código" valor={s.productoCodigo ?? "---"} /></Grid>
        <Grid item xs={6} md={2}><Campo etiqueta="Entrada" valor={"$ "+s.entrada } /></Grid>

        <Grid item xs={6} md={2}>
          <Campo etiqueta="Año del modelo" valor={s.productoAnio ? <Chip size="small" color="primary" label={s.productoAnio} /> : null} />
        </Grid>
        <Grid item xs={6} md={2}>
          <Campo
            etiqueta="Condición / plazo"
            valor={s.plazoMeses ? <Chip size="small" color="primary" variant="outlined" label={`${s.condicionPago ?? 'CREDITO'} · ${s.plazoMeses} meses`} />
              : s.formaPagoNombre ?? s.condicionPago}
          />
        </Grid>
        <Grid item xs={6} md={2}><Campo etiqueta="Agencia" valor={s.agencia ?? 'Sin agencia'} /></Grid>
        {s.productoCategoria && <Grid item xs={6}><Campo etiqueta="Categoría" valor={s.productoCategoria} /></Grid>}
      </Grid>
    </Seccion>
  </>
);

export default DatosSolicitud;
