import { useEffect, useState, type ChangeEvent } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  MenuItem,
  TextField,
  Typography
} from '@mui/material';
import type {
  ConfirmarReferencia,
  GuardarReferencia,
  Persona,
  ReferenciaFcr,
  TipoReferencia
} from '../models/fabricaCredito.models';
import { OPCIONES, moneda, numeroONulo } from '../configs/formatos';

const texto = (v?: string | number | null) => (v === undefined || v === null ? '' : String(v));

// =====================================================================
// Alta / edición de referencia (lo que declara el cliente)
// =====================================================================
interface EditarProps {
  abierto: boolean;
  tipo: TipoReferencia;
  persona: Persona;
  personasDisponibles: Persona[];
  referencia?: ReferenciaFcr | null;
  onCerrar: () => void;
  onGuardar: (datos: GuardarReferencia) => Promise<void>;
}

export const EditarReferenciaDialog = ({
  abierto,
  tipo,
  persona,
  personasDisponibles,
  referencia,
  onCerrar,
  onGuardar
}: EditarProps) => {
  const [form, setForm] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!abierto) return;
    setForm({
      persona: referencia?.persona ?? persona,
      tipo: referencia?.tipo ?? tipo,
      nombre: texto(referencia?.nombre),
      relacion: texto(referencia?.relacion),
      lugarTrabajo: texto(referencia?.lugarTrabajo),
      antiguedadRelacion: texto(referencia?.antiguedadRelacion),
      ciudad: texto(referencia?.ciudad),
      telefono: texto(referencia?.telefono),
      telefonoDomicilio: texto(referencia?.telefonoDomicilio),
      celular: texto(referencia?.celular),
      articulo: texto(referencia?.articulo),
      monto: texto(referencia?.monto),
      numeroCuenta: texto(referencia?.numeroCuenta),
      tipoCuenta: texto(referencia?.tipoCuenta)
    });
  }, [abierto, referencia, tipo, persona]);

  const t = form.tipo as TipoReferencia;
  const set = (campo: string) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [campo]: e.target.value }));

  const etiquetaNombre =
    t === 'COMERCIAL' ? 'Establecimiento' : t === 'BANCARIA' ? 'Banco / institución' : t === 'LABORAL' ? 'Empresa / empleador' : 'Nombres y apellidos';
  const sinTelefono = t !== 'BANCARIA' && !form.telefono?.trim() && !form.celular?.trim() && !form.telefonoDomicilio?.trim();
  const valido = !!form.nombre?.trim() && !sinTelefono;

  const guardar = async () => {
    if (!valido) return;
    try {
      setGuardando(true);
      await onGuardar({
        persona: form.persona as Persona,
        tipo: t,
        nombre: form.nombre.trim(),
        relacion: form.relacion || null,
        lugarTrabajo: form.lugarTrabajo || null,
        antiguedadRelacion: form.antiguedadRelacion || null,
        ciudad: form.ciudad || null,
        telefono: form.telefono || null,
        telefonoDomicilio: form.telefonoDomicilio || null,
        celular: form.celular || null,
        articulo: form.articulo || null,
        monto: numeroONulo(form.monto ?? ''),
        numeroCuenta: form.numeroCuenta || null,
        tipoCuenta: form.tipoCuenta || null
      });
      onCerrar();
    } catch {
      // El interceptor ya mostró el error.
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Dialog open={abierto} onClose={onCerrar} maxWidth="md" fullWidth>
      <DialogTitle>{referencia ? 'Editar referencia' : 'Nueva referencia'}</DialogTitle>
      <DialogContent>
        <Grid container spacing={2} mt={0}>
          <Grid item xs={12} sm={6}>
            <TextField select fullWidth size="small" label="Tipo" value={form.tipo ?? ''} onChange={set('tipo')}>
              {OPCIONES.tipoReferencia.map((o) => (
                <MenuItem key={o.valor} value={o.valor}>{o.texto}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField select fullWidth size="small" label="Referencia de" value={form.persona ?? ''} onChange={set('persona')}
              disabled={personasDisponibles.length < 2}>
              {personasDisponibles.map((p) => (
                <MenuItem key={p} value={p}>{p === 'DEUDOR' ? 'Deudor' : 'Codeudor'}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={t === 'PERSONAL' ? 8 : 12}>
            <TextField fullWidth size="small" required label={etiquetaNombre} value={form.nombre ?? ''} onChange={set('nombre')}
              error={!form.nombre?.trim()} />
          </Grid>
          {t === 'PERSONAL' && (
            <Grid item xs={12} sm={4}>
              <TextField fullWidth size="small" label="Relación con el cliente" value={form.relacion ?? ''} onChange={set('relacion')} />
            </Grid>
          )}
          {t === 'LABORAL' && (
            <>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" label="Persona de contacto / cargo" value={form.relacion ?? ''} onChange={set('relacion')} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" label="Antigüedad del cliente" value={form.antiguedadRelacion ?? ''} onChange={set('antiguedadRelacion')} />
              </Grid>
            </>
          )}
          {t === 'PERSONAL' && (
            <>
              <Grid item xs={12} sm={8}>
                <TextField fullWidth size="small" label="Lugar de trabajo" value={form.lugarTrabajo ?? ''} onChange={set('lugarTrabajo')} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth size="small" label="Antigüedad de la relación" value={form.antiguedadRelacion ?? ''} onChange={set('antiguedadRelacion')} />
              </Grid>
            </>
          )}
          {(t === 'COMERCIAL' || t === 'LABORAL') && (
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" label="Ciudad" value={form.ciudad ?? ''} onChange={set('ciudad')} />
            </Grid>
          )}
          {t === 'COMERCIAL' && (
            <>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" label="Artículo comprado" value={form.articulo ?? ''} onChange={set('articulo')} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" label="Monto" type="number" value={form.monto ?? ''} onChange={set('monto')} />
              </Grid>
            </>
          )}
          {t === 'BANCARIA' && (
            <>
              <Grid item xs={12} sm={6}>
                <TextField select fullWidth size="small" label="Tipo de cuenta" value={form.tipoCuenta ?? ''} onChange={set('tipoCuenta')}>
                  <MenuItem value="">—</MenuItem>
                  {OPCIONES.tipoCuenta.map((o) => (
                    <MenuItem key={o.valor} value={o.valor}>{o.texto}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" label="N° de cuenta / tarjeta" value={form.numeroCuenta ?? ''} onChange={set('numeroCuenta')} />
              </Grid>
            </>
          )}
          <Grid item xs={12} sm={4}>
            <TextField fullWidth size="small" label={t === 'PERSONAL' ? 'Teléfono trabajo' : 'Teléfono'} value={form.telefono ?? ''} onChange={set('telefono')} />
          </Grid>
          {t === 'PERSONAL' && (
            <Grid item xs={12} sm={4}>
              <TextField fullWidth size="small" label="Teléfono domicilio" value={form.telefonoDomicilio ?? ''} onChange={set('telefonoDomicilio')} />
            </Grid>
          )}
          <Grid item xs={12} sm={4}>
            <TextField fullWidth size="small" label="Celular" value={form.celular ?? ''} onChange={set('celular')} />
          </Grid>
          {sinTelefono && (
            <Grid item xs={12}>
              <Alert severity="warning">Ingrese al menos un teléfono de contacto.</Alert>
            </Grid>
          )}
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onCerrar}>Cancelar</Button>
        <Button variant="contained" onClick={guardar} disabled={!valido || guardando}>Guardar</Button>
      </DialogActions>
    </Dialog>
  );
};

// =====================================================================
// Resultado de la llamada de confirmación (hoja 4. CF DATOS)
// =====================================================================
interface ConfirmarProps {
  abierto: boolean;
  referencia: ReferenciaFcr | null;
  onCerrar: () => void;
  onGuardar: (datos: ConfirmarReferencia) => Promise<void>;
}

export const ConfirmarReferenciaDialog = ({ abierto, referencia, onCerrar, onGuardar }: ConfirmarProps) => {
  const [form, setForm] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!abierto || !referencia) return;
    setForm({
      resultado: referencia.resultado === 'PENDIENTE' ? 'CONFIRMADO' : referencia.resultado,
      datoCorregido: texto(referencia.datoCorregido),
      comentario: texto(referencia.comentario),
      montoCredito: texto(referencia.montoCredito),
      saldoPendiente: texto(referencia.saldoPendiente),
      comportamientoPago: texto(referencia.comportamientoPago),
      plazoCredito: texto(referencia.plazoCredito),
      fechaApertura: texto(referencia.fechaApertura),
      saldoPromedio: texto(referencia.saldoPromedio),
      numeroProtestos: texto(referencia.numeroProtestos)
    });
  }, [abierto, referencia]);

  if (!referencia) return null;
  const t = referencia.tipo;
  const set = (campo: string) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [campo]: e.target.value }));
  const exigeComentario = form.resultado === 'NO_CONFIRMADO';
  const valido = !!form.resultado && (!exigeComentario || !!form.comentario?.trim());

  const telefonos = [referencia.celular, referencia.telefono, referencia.telefonoDomicilio].filter(Boolean).join(' / ');

  const guardar = async () => {
    try {
      setGuardando(true);
      await onGuardar({
        resultado: form.resultado as ConfirmarReferencia['resultado'],
        datoCorregido: form.datoCorregido || null,
        comentario: form.comentario || null,
        montoCredito: numeroONulo(form.montoCredito ?? ''),
        saldoPendiente: numeroONulo(form.saldoPendiente ?? ''),
        comportamientoPago: form.comportamientoPago || null,
        plazoCredito: form.plazoCredito || null,
        fechaApertura: form.fechaApertura || null,
        saldoPromedio: form.saldoPromedio || null,
        numeroProtestos: numeroONulo(form.numeroProtestos ?? '')
      });
      onCerrar();
    } catch {
      // El interceptor ya mostró el error.
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Dialog open={abierto} onClose={onCerrar} maxWidth="md" fullWidth>
      <DialogTitle>Confirmar referencia {t.toLowerCase()}</DialogTitle>
      <DialogContent>
        <Alert severity="info" sx={{ mb: 2 }}>
          <Typography variant="body2"><b>{referencia.nombre}</b>{referencia.relacion ? ` · ${referencia.relacion}` : ''}</Typography>
          {telefonos && <Typography variant="body2">Teléfonos: {telefonos}</Typography>}
          {t === 'COMERCIAL' && referencia.articulo && (
            <Typography variant="body2">Artículo: {referencia.articulo} · Monto declarado: {moneda(referencia.monto)}</Typography>
          )}
          {t === 'BANCARIA' && (
            <Typography variant="body2">Cuenta: {referencia.tipoCuenta ?? '—'} {referencia.numeroCuenta ?? ''}</Typography>
          )}
          <Typography variant="caption">
            Confirme con la referencia que la información proporcionada por el cliente es correcta.
            Intentos de contacto registrados: {referencia.intentosContacto}
          </Typography>
        </Alert>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <TextField select fullWidth size="small" label="Resultado" value={form.resultado ?? ''} onChange={set('resultado')}>
              {OPCIONES.resultadoReferencia.map((o) => (
                <MenuItem key={o.valor} value={o.valor}>{o.texto}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField fullWidth size="small" label="Dato corregido" value={form.datoCorregido ?? ''} onChange={set('datoCorregido')} />
          </Grid>
          {t === 'COMERCIAL' && (
            <>
              <Grid item xs={6} sm={3}>
                <TextField fullWidth size="small" type="number" label="Monto del crédito" value={form.montoCredito ?? ''} onChange={set('montoCredito')} />
              </Grid>
              <Grid item xs={6} sm={3}>
                <TextField fullWidth size="small" type="number" label="Saldo pendiente" value={form.saldoPendiente ?? ''} onChange={set('saldoPendiente')} />
              </Grid>
              <Grid item xs={6} sm={3}>
                <TextField select fullWidth size="small" label="Comportamiento de pago" value={form.comportamientoPago ?? ''} onChange={set('comportamientoPago')}>
                  <MenuItem value="">—</MenuItem>
                  {OPCIONES.comportamientoPago.map((o) => (
                    <MenuItem key={o.valor} value={o.valor}>{o.texto}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={6} sm={3}>
                <TextField fullWidth size="small" label="Plazo" value={form.plazoCredito ?? ''} onChange={set('plazoCredito')} />
              </Grid>
            </>
          )}
          {t === 'BANCARIA' && (
            <>
              <Grid item xs={6} sm={3}>
                <TextField fullWidth size="small" type="date" label="Fecha de apertura" InputLabelProps={{ shrink: true }}
                  value={form.fechaApertura ?? ''} onChange={set('fechaApertura')} />
              </Grid>
              <Grid item xs={6} sm={3}>
                <TextField fullWidth size="small" label="Saldo promedio" value={form.saldoPromedio ?? ''} onChange={set('saldoPromedio')} />
              </Grid>
              <Grid item xs={6} sm={3}>
                <TextField fullWidth size="small" type="number" label="N° de protestos" value={form.numeroProtestos ?? ''} onChange={set('numeroProtestos')} />
              </Grid>
              <Grid item xs={6} sm={3}>
                <TextField fullWidth size="small" label="Plazo" value={form.plazoCredito ?? ''} onChange={set('plazoCredito')} />
              </Grid>
            </>
          )}
          <Grid item xs={12}>
            <TextField fullWidth multiline minRows={2} size="small" label="Comentarios" value={form.comentario ?? ''} onChange={set('comentario')}
              required={exigeComentario} error={exigeComentario && !form.comentario?.trim()} />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onCerrar}>Cancelar</Button>
        <Button variant="contained" onClick={guardar} disabled={!valido || guardando}>Guardar confirmación</Button>
      </DialogActions>
    </Dialog>
  );
};
