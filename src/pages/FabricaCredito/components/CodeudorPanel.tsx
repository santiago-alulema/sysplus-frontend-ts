import { useEffect, useState } from 'react';
import { Alert, Autocomplete, Button, CircularProgress, Stack, TextField } from '@mui/material';
import LinkIcon from '@mui/icons-material/Link';
import LinkOffIcon from '@mui/icons-material/LinkOff';
import { showAlertConfirm } from '@/utils/modalAlerts';
import type { ExpedienteFcr, SolicitudBusqueda } from '../models/fabricaCredito.models';
import { asignarCodeudor, buscarSolicitudes } from '../services/fabricaCredito.service';
import { fecha } from '../configs/formatos';
import { Seccion } from './Comunes';
import SolicitudResumen from './SolicitudResumen';

interface Props {
  expediente: ExpedienteFcr;
  editable: boolean;
  onGuardado: (expediente: ExpedienteFcr) => void;
}

/** El codeudor llena su propia solicitud web; aquí se vincula (reemplaza a la hoja "3.1. SC CODEUDOR"). */
const CodeudorPanel = ({ expediente, editable, onGuardado }: Props) => {
  const [filtro, setFiltro] = useState('');
  const [opciones, setOpciones] = useState<SolicitudBusqueda[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [seleccion, setSeleccion] = useState<SolicitudBusqueda | null>(null);

  useEffect(() => {
    if (filtro.trim().length < 3) {
      setOpciones([]);
      return;
    }
    let vigente = true;
    const t = setTimeout(() => {
      setBuscando(true);
      buscarSolicitudes(filtro.trim())
        .then((lista) => vigente && setOpciones(lista.filter((s) => s.solicitudId !== expediente.deudor.id)))
        .catch(() => vigente && setOpciones([]))
        .finally(() => vigente && setBuscando(false));
    }, 350);
    return () => {
      vigente = false;
      clearTimeout(t);
    };
  }, [filtro, expediente.deudor.id]);

  const vincular = async (solicitudId: string | null) => {
    const pregunta = solicitudId
      ? '¿Vincular esta solicitud como codeudor?'
      : '¿Quitar el codeudor? Se eliminará lo registrado para él (confirmación, verificación, documentos).';
    if (!(await showAlertConfirm({ title: pregunta, type: 'question' }))) return;
    try {
      onGuardado(await asignarCodeudor(expediente.id, solicitudId));
      setSeleccion(null);
      setFiltro('');
    } catch {
      // El interceptor ya mostró el error.
    }
  };

  return (
    <>
      {editable && (
        <Seccion titulo={expediente.codeudor ? 'Cambiar codeudor' : 'Vincular codeudor'}>
          <Alert severity="info" sx={{ mb: 2 }}>
            El codeudor debe llenar su propia solicitud de crédito. Búsquela por cédula, nombre o número de solicitud (SC-…).
          </Alert>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <Autocomplete
              sx={{ flex: 1 }}
              options={opciones}
              value={seleccion}
              onChange={(_, v) => setSeleccion(v)}
              inputValue={filtro}
              onInputChange={(_, v) => setFiltro(v)}
              filterOptions={(x) => x}
              getOptionLabel={(o) => `${o.cliente} · ${o.cedula} · ${o.numeroSolicitud}`}
              isOptionEqualToValue={(a, b) => a.solicitudId === b.solicitudId}
              loading={buscando}
              noOptionsText={filtro.trim().length < 3 ? 'Escriba al menos 3 caracteres' : 'Sin resultados'}
              renderOption={(props, o) => (
                <li {...props} key={o.solicitudId}>
                  {o.cliente} · {o.cedula} · {o.numeroSolicitud} · {fecha(o.fechaSolicitud)}
                </li>
              )}
              renderInput={(params) => (
                <TextField
                  {...params}
                  size="small"
                  label="Solicitud del codeudor"
                  InputProps={{
                    ...params.InputProps,
                    endAdornment: (
                      <>
                        {buscando && <CircularProgress size={18} />}
                        {params.InputProps.endAdornment}
                      </>
                    )
                  }}
                />
              )}
            />
            <Button variant="contained" startIcon={<LinkIcon />} disabled={!seleccion} onClick={() => seleccion && vincular(seleccion.solicitudId)}>
              Vincular
            </Button>
            {expediente.codeudor && (
              <Button color="error" startIcon={<LinkOffIcon />} onClick={() => vincular(null)}>
                Quitar codeudor
              </Button>
            )}
          </Stack>
        </Seccion>
      )}

      {expediente.codeudor ? (
        <SolicitudResumen solicitud={expediente.codeudor} titulo="Solicitud del codeudor" />
      ) : (
        <Alert severity="warning">El expediente no tiene codeudor.</Alert>
      )}
    </>
  );
};

export default CodeudorPanel;
