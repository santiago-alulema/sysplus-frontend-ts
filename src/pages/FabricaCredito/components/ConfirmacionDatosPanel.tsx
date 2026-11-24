import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Link,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import EditIcon from '@mui/icons-material/Edit';
import PhoneInTalkIcon from '@mui/icons-material/PhoneInTalk';
import SaveIcon from '@mui/icons-material/Save';
import { showAlert, showAlertConfirm } from '@/utils/modalAlerts';
import type {
  ConfirmacionDato,
  ConfirmacionFcr,
  Persona,
  ReferenciaFcr,
  ResultadoDato,
  TipoReferencia
} from '../models/fabricaCredito.models';
import {
  actualizarReferencia,
  confirmarReferencia,
  crearReferencia,
  eliminarReferencia,
  guardarConfirmacionDatos,
  obtenerConfirmacion
} from '../services/fabricaCredito.service';
import { OPCIONES, fechaHora } from '../configs/formatos';
import { ResultadoChip, Seccion } from './Comunes';
import { ConfirmarReferenciaDialog, EditarReferenciaDialog } from './ReferenciaDialogs';

interface Props {
  expedienteId: string;
  /** Se invoca después de guardar para refrescar lo pendiente de la mesa. */
  onCambio?: () => void;
}

const MINIMOS: Partial<Record<TipoReferencia, { cantidad: number; texto: string }>> = {
  PERSONAL: { cantidad: 2, texto: 'Mínimo 2 referencias personales (obligatorio)' },
  COMERCIAL: { cantidad: 1, texto: 'Se recomienda mínimo 1 referencia comercial' }
};

const telefonoLink = (numero?: string | null) =>
  numero ? (
    <Link href={`tel:${numero}`} underline="hover" display="block">
      {numero}
    </Link>
  ) : null;

/** Mesa de confirmación de datos (hoja "4. CF DATOS"): datos declarados del solicitante y referencias. */
const ConfirmacionDatosPanel = ({ expedienteId, onCambio }: Props) => {
  const [info, setInfo] = useState<ConfirmacionFcr | null>(null);
  const [datos, setDatos] = useState<ConfirmacionDato[]>([]);
  const [modificados, setModificados] = useState<Set<string>>(new Set());
  const [guardandoDatos, setGuardandoDatos] = useState(false);
  const [edicion, setEdicion] = useState<{ tipo: TipoReferencia; persona: Persona; referencia?: ReferenciaFcr | null } | null>(null);
  const [confirmando, setConfirmando] = useState<ReferenciaFcr | null>(null);

  const cargar = useCallback(async () => {
    try {
      const respuesta = await obtenerConfirmacion(expedienteId);
      setInfo(respuesta);
      setDatos(respuesta.datos);
      setModificados(new Set());
    } catch {
      // El interceptor ya mostró el error.
    }
  }, [expedienteId]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const personas = useMemo<Persona[]>(() => (info?.codeudor ? ['DEUDOR', 'CODEUDOR'] : ['DEUDOR']), [info]);

  if (!info) {
    return (
      <Box display="flex" justifyContent="center" p={4}>
        <CircularProgress />
      </Box>
    );
  }

  const editable = info.puedeEditar;

  const cambiarDato = (id: string, cambios: Partial<ConfirmacionDato>) => {
    setDatos((lista) => lista.map((d) => (d.id === id ? { ...d, ...cambios } : d)));
    setModificados((s) => new Set(s).add(id));
  };

  const confirmarTodo = (persona: Persona) => {
    datos
      .filter((d) => d.persona === persona && d.resultado === 'PENDIENTE')
      .forEach((d) => cambiarDato(d.id, { resultado: 'CONFIRMADO' }));
  };

  const guardarDatos = async () => {
    const cambios = datos.filter((d) => modificados.has(d.id));
    const sinCorreccion = cambios.find((d) => d.resultado === 'CORREGIDO' && !d.valorCorregido?.trim());
    if (sinCorreccion) {
      showAlert({ title: 'Falta el dato corregido', message: `Ingrese el dato corregido de <b>${sinCorreccion.etiqueta}</b>.`, type: 'warning' });
      return;
    }
    try {
      setGuardandoDatos(true);
      await guardarConfirmacionDatos(
        expedienteId,
        cambios.map((d) => ({ id: d.id, resultado: d.resultado, valorCorregido: d.valorCorregido, comentario: d.comentario }))
      );
      await cargar();
      onCambio?.();
      showAlert({ title: 'Confirmación guardada', type: 'success' });
    } catch {
      // El interceptor ya mostró el error.
    } finally {
      setGuardandoDatos(false);
    }
  };

  const borrarReferencia = async (r: ReferenciaFcr) => {
    const ok = await showAlertConfirm({ title: '¿Eliminar la referencia?', message: r.nombre, type: 'warning' });
    if (!ok) return;
    try {
      await eliminarReferencia(expedienteId, r.id);
      await cargar();
      onCambio?.();
    } catch {
      // El interceptor ya mostró el error.
    }
  };

  const solicitudDe = (p: Persona) => (p === 'DEUDOR' ? info.deudor : info.codeudor!);

  return (
    <>
      {!editable && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Solo lectura: el expediente está cerrado o su departamento no trabaja en la mesa actual.
        </Alert>
      )}

      {/* ---------------- A. Datos declarados del solicitante ---------------- */}
      {personas.map((persona) => {
        const s = solicitudDe(persona);
        const filas = datos.filter((d) => d.persona === persona);
        const pendientes = filas.filter((d) => d.resultado === 'PENDIENTE').length;
        return (
          <Seccion
            key={persona}
            titulo={`Datos del ${persona === 'DEUDOR' ? 'deudor' : 'codeudor'}: ${s.nombresApellidos} (${s.cedula})`}
            accion={
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip size="small" icon={<PhoneInTalkIcon />} label={s.celular} component="a" href={`tel:${s.celular}`} clickable />
                <Chip size="small" color={pendientes ? 'warning' : 'success'} label={pendientes ? `${pendientes} por confirmar` : 'Todo confirmado'} />
                {editable && pendientes > 0 && (
                  <Button size="small" startIcon={<DoneAllIcon />} onClick={() => confirmarTodo(persona)}>
                    Marcar todo confirmado
                  </Button>
                )}
              </Stack>
            }
          >
            <Box sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell width="16%">Dato</TableCell>
                    <TableCell width="24%">Declarado en la solicitud</TableCell>
                    <TableCell width="15%">Resultado</TableCell>
                    <TableCell width="20%">Dato corregido</TableCell>
                    <TableCell width="25%">Comentario</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filas.map((d) => (
                    <TableRow key={d.id} selected={modificados.has(d.id)}>
                      <TableCell>
                        <Typography variant="body2" fontWeight={500}>{d.etiqueta}</Typography>
                        {d.usuarioConfirma && (
                          <Typography variant="caption" color="text.secondary">
                            {d.usuarioConfirma} · {fechaHora(d.fechaConfirma)}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>{d.valorDeclarado}</TableCell>
                      <TableCell>
                        {editable ? (
                          <TextField select size="small" fullWidth value={d.resultado}
                            onChange={(e) => cambiarDato(d.id, { resultado: e.target.value as ResultadoDato })}>
                            {OPCIONES.resultadoDato.map((o) => (
                              <MenuItem key={o.valor} value={o.valor}>{o.texto}</MenuItem>
                            ))}
                          </TextField>
                        ) : (
                          <ResultadoChip valor={d.resultado} />
                        )}
                      </TableCell>
                      <TableCell>
                        {editable ? (
                          <TextField size="small" fullWidth disabled={d.resultado !== 'CORREGIDO'} value={d.valorCorregido ?? ''}
                            error={d.resultado === 'CORREGIDO' && !d.valorCorregido?.trim()}
                            onChange={(e) => cambiarDato(d.id, { valorCorregido: e.target.value })} />
                        ) : (
                          d.valorCorregido ?? '—'
                        )}
                      </TableCell>
                      <TableCell>
                        {editable ? (
                          <TextField size="small" fullWidth value={d.comentario ?? ''}
                            onChange={(e) => cambiarDato(d.id, { comentario: e.target.value })} />
                        ) : (
                          d.comentario ?? '—'
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          </Seccion>
        );
      })}

      {editable && (
        <Stack direction="row" justifyContent="flex-end" mb={3}>
          <Button variant="contained" startIcon={<SaveIcon />} disabled={modificados.size === 0 || guardandoDatos} onClick={guardarDatos}>
            Guardar confirmación de datos {modificados.size > 0 ? `(${modificados.size})` : ''}
          </Button>
        </Stack>
      )}

      {/* ---------------- Referencias ---------------- */}
      {OPCIONES.tipoReferencia.map(({ valor, texto }) => {
        const tipo = valor as TipoReferencia;
        const referencias = info.referencias.filter((r) => r.tipo === tipo);
        const minimo = MINIMOS[tipo];
        const deudor = referencias.filter((r) => r.persona === 'DEUDOR').length;
        return (
          <Seccion
            key={tipo}
            titulo={`Referencias ${texto.toLowerCase()}s`}
            accion={
              <Stack direction="row" spacing={1} alignItems="center">
                {minimo && (
                  <Chip size="small" variant="outlined" color={deudor >= minimo.cantidad ? 'success' : 'warning'} label={minimo.texto} />
                )}
                {editable && (
                  <Button size="small" startIcon={<AddIcon />} onClick={() => setEdicion({ tipo, persona: 'DEUDOR' })}>
                    Agregar
                  </Button>
                )}
              </Stack>
            }
          >
            {referencias.length === 0 ? (
              <Typography variant="body2" color="text.secondary">Sin referencias registradas.</Typography>
            ) : (
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      {personas.length > 1 && <TableCell>De</TableCell>}
                      <TableCell>{tipo === 'COMERCIAL' ? 'Establecimiento' : tipo === 'BANCARIA' ? 'Banco' : 'Nombre'}</TableCell>
                      <TableCell>Detalle</TableCell>
                      <TableCell>Teléfonos</TableCell>
                      <TableCell>Resultado</TableCell>
                      <TableCell>Comentario</TableCell>
                      <TableCell align="right">Acciones</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {referencias.map((r) => (
                      <TableRow key={r.id}>
                        {personas.length > 1 && <TableCell>{r.persona === 'DEUDOR' ? 'Deudor' : 'Codeudor'}</TableCell>}
                        <TableCell>
                          <Typography variant="body2" fontWeight={500}>{r.nombre}</Typography>
                          {r.relacion && <Typography variant="caption" color="text.secondary">{r.relacion}</Typography>}
                        </TableCell>
                        <TableCell>
                          <Detalle referencia={r} />
                        </TableCell>
                        <TableCell>
                          {telefonoLink(r.celular)}
                          {telefonoLink(r.telefono)}
                          {telefonoLink(r.telefonoDomicilio)}
                        </TableCell>
                        <TableCell>
                          <ResultadoChip valor={r.resultado}
                            texto={OPCIONES.resultadoReferencia.find((o) => o.valor === r.resultado)?.texto} />
                          {r.usuarioConfirma && (
                            <Typography variant="caption" color="text.secondary" display="block">
                              {r.usuarioConfirma} · {fechaHora(r.fechaConfirma)}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell sx={{ maxWidth: 260 }}>
                          {r.datoCorregido && <Typography variant="caption" display="block">Corregido: {r.datoCorregido}</Typography>}
                          <Typography variant="body2">{r.comentario ?? '—'}</Typography>
                        </TableCell>
                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                          {editable && (
                            <>
                              <Tooltip title="Registrar llamada / confirmación">
                                <IconButton size="small" color="primary" onClick={() => setConfirmando(r)}>
                                  <PhoneInTalkIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Editar">
                                <IconButton size="small" onClick={() => setEdicion({ tipo: r.tipo, persona: r.persona, referencia: r })}>
                                  <EditIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Eliminar">
                                <IconButton size="small" color="error" onClick={() => borrarReferencia(r)}>
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            )}
          </Seccion>
        );
      })}

      <EditarReferenciaDialog
        abierto={!!edicion}
        tipo={edicion?.tipo ?? 'PERSONAL'}
        persona={edicion?.persona ?? 'DEUDOR'}
        personasDisponibles={personas}
        referencia={edicion?.referencia}
        onCerrar={() => setEdicion(null)}
        onGuardar={async (datosReferencia) => {
          if (edicion?.referencia) await actualizarReferencia(expedienteId, edicion.referencia.id, datosReferencia);
          else await crearReferencia(expedienteId, datosReferencia);
          await cargar();
          onCambio?.();
        }}
      />

      <ConfirmarReferenciaDialog
        abierto={!!confirmando}
        referencia={confirmando}
        onCerrar={() => setConfirmando(null)}
        onGuardar={async (confirmacion) => {
          await confirmarReferencia(expedienteId, confirmando!.id, confirmacion);
          await cargar();
          onCambio?.();
        }}
      />
    </>
  );
};

const Detalle = ({ referencia: r }: { referencia: ReferenciaFcr }) => {
  const lineas: string[] = [];
  if (r.tipo === 'PERSONAL') {
    if (r.lugarTrabajo) lineas.push(`Trabaja en: ${r.lugarTrabajo}`);
    if (r.antiguedadRelacion) lineas.push(`Relación: ${r.antiguedadRelacion}`);
  }
  if (r.tipo === 'COMERCIAL') {
    if (r.ciudad) lineas.push(r.ciudad);
    if (r.articulo) lineas.push(`Artículo: ${r.articulo}`);
    if (r.montoCredito != null) lineas.push(`Crédito: $${r.montoCredito} · Saldo: $${r.saldoPendiente ?? 0}`);
    if (r.comportamientoPago) lineas.push(`Pagos: ${r.comportamientoPago.toLowerCase()}`);
  }
  if (r.tipo === 'BANCARIA') {
    if (r.tipoCuenta || r.numeroCuenta) lineas.push(`${r.tipoCuenta ?? ''} ${r.numeroCuenta ?? ''}`.trim());
    if (r.saldoPromedio) lineas.push(`Saldo prom.: ${r.saldoPromedio}`);
    if (r.numeroProtestos != null) lineas.push(`Protestos: ${r.numeroProtestos}`);
  }
  if (r.tipo === 'LABORAL') {
    if (r.ciudad) lineas.push(r.ciudad);
    if (r.antiguedadRelacion) lineas.push(`Antigüedad: ${r.antiguedadRelacion}`);
  }
  if (lineas.length === 0) return <>—</>;
  return (
    <>
      {lineas.map((l, i) => (
        <Fragment key={i}>
          <Typography variant="caption" display="block">{l}</Typography>
        </Fragment>
      ))}
    </>
  );
};

export default ConfirmacionDatosPanel;
