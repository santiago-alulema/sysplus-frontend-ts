import { useEffect, useState } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Paper,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import SaveIcon from '@mui/icons-material/Save';
import type { CatalogosCruce, ConceptoCruce, OpcionCatalogo, ReglaManual } from './cruceNomina.models';
import { catalogos, guardarConceptos, guardarReglasManual, listarConceptos, listarReglasManual } from './cruceNomina.service';

interface Props {
  open: boolean;
  onClose: () => void;
  onGuardado: () => void;
}

const NUEVO: ConceptoCruce = { id: 0, codigo: '', nombre: '', orden: 0, conceptosRol: [], cuentas: [], baseIess: true, activo: true };

/** Selector de códigos con nombre: permite escribir códigos que no estén en el catálogo. */
const Codigos = ({ label, valor, opciones, onChange, ayuda }: {
  label: string; valor: string[]; opciones: OpcionCatalogo[]; onChange: (v: string[]) => void; ayuda?: string;
}) => {
  const nombre = (c: string) => opciones.find((o) => o.codigo === c)?.nombre;
  return (
    <Autocomplete
      multiple
      freeSolo
      size="small"
      options={opciones.map((o) => o.codigo)}
      value={valor}
      onChange={(_, v) => onChange((v as string[]).map((x) => x.trim()).filter(Boolean))}
      filterOptions={(ops, st) => {
        const q = st.inputValue.toUpperCase();
        return ops.filter((o) => o.toUpperCase().includes(q) || (nombre(o) ?? '').toUpperCase().includes(q)).slice(0, 60);
      }}
      renderOption={(props, o) => (
        <li {...props} key={o}>
          <Box>
            <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{o}</Typography>
            <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{nombre(o)}</Typography>
          </Box>
        </li>
      )}
      renderTags={(v, getTagProps) => v.map((o, i) => (
        <Tooltip key={o} title={nombre(o) ?? 'No existe en Openbravo'}>
          <Chip size="small" label={o} color={nombre(o) ? 'default' : 'warning'} {...getTagProps({ index: i })} />
        </Tooltip>
      ))}
      renderInput={(p) => <TextField {...p} label={label} helperText={ayuda} />}
    />
  );
};

/** Qué conceptos del rol y qué cuentas contables forman cada concepto a cuadrar. */
const ConfiguracionCruceDialog = ({ open, onClose, onGuardado }: Props) => {
  const [lista, setLista] = useState<ConceptoCruce[]>([]);
  const [cat, setCat] = useState<CatalogosCruce>({ conceptosRol: [], cuentas: [] });
  const [reglas, setReglas] = useState<string[]>([]);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCargando(true);
    Promise.all([listarConceptos(), catalogos(), listarReglasManual()])
      .then(([l, c, r]) => { setLista(l); setCat(c); setReglas(r.filter((x) => x.activo).map((x) => x.texto)); })
      .catch(() => { /* el error ya se mostró */ })
      .finally(() => setCargando(false));
  }, [open]);

  const editar = (i: number, cambio: Partial<ConceptoCruce>) => setLista((l) => l.map((c, j) => (j === i ? { ...c, ...cambio } : c)));
  const subir = (i: number) => setLista((l) => {
    if (i === 0) return l;
    const n = [...l];
    [n[i - 1], n[i]] = [n[i], n[i - 1]];
    return n;
  });

  const cuentasRepetidas = (() => {
    const vistas = new Map<string, string>();
    const rep: string[] = [];
    lista.filter((c) => c.activo).forEach((c) => c.cuentas.forEach((x) => {
      if (vistas.has(x)) rep.push(`${x} (${vistas.get(x)} y ${c.nombre})`);
      else vistas.set(x, c.nombre);
    }));
    return rep;
  })();
  const valido = lista.length > 0 && lista.every((c) => c.codigo.trim().length >= 2 && c.nombre.trim().length >= 2) && cuentasRepetidas.length === 0;

  const guardar = async () => {
    setGuardando(true);
    try {
      setLista(await guardarConceptos(lista.map((c, i) => ({ ...c, orden: i + 1 }))));
      const guardadas = await guardarReglasManual(reglas.map((texto): ReglaManual => ({ id: 0, texto, activo: true })));
      setReglas(guardadas.map((x) => x.texto));
      onGuardado();
      onClose();
    } catch {
      /* el error ya se mostró */
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>
        Configuración del cruce
        <Typography variant="body2" color="text.secondary">
          Por cada concepto: qué conceptos del rol de Openbravo y qué cuentas contables lo forman. Los marcados como "Base IESS" se suman para comparar con la planilla del IESS.
        </Typography>
      </DialogTitle>
      <DialogContent sx={{ pt: '10px !important' }}>
        {cargando ? (
          <Box sx={{ py: 6, textAlign: 'center' }}><CircularProgress size={28} /></Box>
        ) : (
          <Stack spacing={1.5}>
            {lista.map((c, i) => (
              <Paper key={i} variant="outlined" sx={{ p: 1.5, borderRadius: 2, opacity: c.activo ? 1 : 0.55 }}>
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }} sx={{ mb: 1.5 }}>
                  <TextField size="small" label="Código" value={c.codigo} sx={{ width: { md: 170 } }}
                    onChange={(e) => editar(i, { codigo: e.target.value.toUpperCase().replace(/\s/g, '_') })} />
                  <TextField size="small" label="Concepto" value={c.nombre} sx={{ flex: 1 }} onChange={(e) => editar(i, { nombre: e.target.value })} />
                  <FormControlLabel sx={{ m: 0 }} control={<Switch size="small" checked={c.baseIess} onChange={(e) => editar(i, { baseIess: e.target.checked })} />} label="Base IESS" />
                  <FormControlLabel sx={{ m: 0 }} control={<Switch size="small" checked={c.activo} onChange={(e) => editar(i, { activo: e.target.checked })} />} label="Activo" />
                  <Tooltip title="Subir"><span><IconButton size="small" disabled={i === 0} onClick={() => subir(i)}><ArrowUpwardIcon fontSize="small" /></IconButton></span></Tooltip>
                  <Tooltip title="Quitar"><IconButton size="small" onClick={() => setLista((l) => l.filter((_, j) => j !== i))}><DeleteOutlineIcon fontSize="small" /></IconButton></Tooltip>
                </Stack>
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
                  <Box sx={{ flex: 1 }}>
                    <Codigos label="Conceptos del rol (Openbravo)" valor={c.conceptosRol} opciones={cat.conceptosRol}
                      onChange={(v) => editar(i, { conceptosRol: v })} ayuda="Ej.: SUEL_MENS, COMISIONE" />
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <Codigos label="Cuentas contables" valor={c.cuentas} opciones={cat.cuentas}
                      onChange={(v) => editar(i, { cuentas: v.map((x) => x.replace(/\./g, '')) })} ayuda="Sin puntos, ej.: 50201010101" />
                  </Box>
                </Stack>
              </Paper>
            ))}
            <Button startIcon={<AddIcon />} onClick={() => setLista((l) => [...l, { ...NUEVO, orden: l.length + 1 }])} sx={{ alignSelf: 'flex-start' }}>
              Agregar concepto
            </Button>
            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
              <Typography sx={{ fontWeight: 700, fontSize: 14 }}>Asientos manuales esperados</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>
                Si la descripción de un asiento manual contiene alguno de estos textos (sin importar mayúsculas ni tildes), se toma como ajuste esperado
                (p. ej. la reclasificación mensual de vacaciones): se muestra aparte y no cuenta como diferencia. Los demás asientos manuales salen como "Asiento manual (revisar)".
              </Typography>
              <Autocomplete
                multiple
                freeSolo
                size="small"
                options={[] as string[]}
                value={reglas}
                onChange={(_, v) => setReglas(Array.from(new Set((v as string[]).map((x) => x.trim().toUpperCase()).filter((x) => x.length >= 3))))}
                renderTags={(v, getTagProps) => v.map((o, i) => <Chip size="small" color="info" label={o} {...getTagProps({ index: i })} key={o} />)}
                renderInput={(p) => <TextField {...p} label="Textos en la descripción" helperText="Escriba el texto y presione Enter. Ej.: VACACIONES" />}
              />
            </Paper>
            {cuentasRepetidas.length > 0 && <Alert severity="error">Cuentas en más de un concepto: {cuentasRepetidas.join('; ')}</Alert>}
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="outlined" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={!valido || guardando} onClick={guardar}
          startIcon={guardando ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}>Guardar</Button>
      </DialogActions>
    </Dialog>
  );
};

export default ConfiguracionCruceDialog;
