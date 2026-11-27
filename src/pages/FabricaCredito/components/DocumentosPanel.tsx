import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Checkbox, Chip, IconButton, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography } from '@mui/material';
import AddPhotoAlternateIcon from '@mui/icons-material/AddPhotoAlternate';
import ImageIcon from '@mui/icons-material/Image';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import { showAlertConfirm } from '@/utils/modalAlerts';
import SaveIcon from '@mui/icons-material/Save';
import type { DocumentoFcr, Persona } from '../models/fabricaCredito.models';
import {
  eliminarArchivoDocumento,
  guardarDocumentos,
  obtenerDocumentos,
  subirArchivoDocumento,
  verArchivoDocumento
} from '../services/fabricaCredito.service';
import { fechaHora } from '../configs/formatos';
import { Seccion } from './Comunes';

interface Props {
  expedienteId: string;
  editable: boolean;
  /** Cambia cuando se vincula / quita el codeudor para recargar la lista. */
  codeudorId?: string | null;
  onCambio?: () => void;
}

const clave = (d: Pick<DocumentoFcr, 'requisitoId' | 'persona'>) => `${d.persona}-${d.requisitoId}`;

/** Hoja "8. DCTOS.": documentos de respaldo por persona. */
const DocumentosPanel = ({ expedienteId, editable, codeudorId, onCambio }: Props) => {
  const [docs, setDocs] = useState<DocumentoFcr[]>([]);
  const [modificados, setModificados] = useState<Set<string>>(new Set());
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(() => {
    obtenerDocumentos(expedienteId)
      .then((lista) => {
        setDocs(lista);
        setModificados(new Set());
      })
      .catch(() => {
    // Manejo del error
  });
  }, [expedienteId]);

  useEffect(() => {
    cargar();
  }, [cargar, codeudorId]);

  const [subiendo, setSubiendo] = useState<string | null>(null);

  const subir = async (d: DocumentoFcr, archivo?: File | null) => {
    if (!archivo) return;
    try {
      setSubiendo(clave(d));
      setDocs(await subirArchivoDocumento(expedienteId, d.requisitoId, d.persona, archivo));
      setModificados(new Set());
      onCambio?.();
    } catch {
      // El interceptor / axios ya informó el error.
    } finally {
      setSubiendo(null);
    }
  };

  const eliminar = async (archivoId: string, nombre: string) => {
    if (!(await showAlertConfirm({ title: '¿Eliminar el archivo?', message: nombre, type: 'warning' }))) return;
    try {
      setDocs(await eliminarArchivoDocumento(expedienteId, archivoId));
      onCambio?.();
    } catch {
      // El interceptor ya mostró el error.
    }
  };

  const personas = useMemo(() => Array.from(new Set(docs.map((d) => d.persona))) as Persona[], [docs]);

  const cambiar = (d: DocumentoFcr, cambios: Partial<DocumentoFcr>) => {
    setDocs((lista) => lista.map((x) => (clave(x) === clave(d) ? { ...x, ...cambios } : x)));
    setModificados((s) => new Set(s).add(clave(d)));
  };

  const guardar = async () => {
    try {
      setGuardando(true);
      const lista = await guardarDocumentos(
        expedienteId,
        docs.filter((d) => modificados.has(clave(d)))
          .map((d) => ({ requisitoId: d.requisitoId, persona: d.persona, entregado: d.entregado, observacion: d.observacion }))
      );
      setDocs(lista);
      setModificados(new Set());
      onCambio?.();
    } catch {
      // El interceptor ya mostró el error.
    } finally {
      setGuardando(false);
    }
  };

  return (
    <>
      {personas.map((persona) => {
        const lista = docs.filter((d) => d.persona === persona);
        const entregados = lista.filter((d) => d.entregado).length;
        return (
          <Seccion key={persona} titulo={`Documentos de respaldo · ${persona === 'DEUDOR' ? 'Deudor' : 'Codeudor'}`}
            accion={<Chip size="small" label={`${entregados} de ${lista.length} entregados`} color={entregados === lista.length ? 'success' : 'default'} />}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell padding="checkbox">Entregado</TableCell>
                  <TableCell>Requisito</TableCell>
                  <TableCell width="25%">Observación</TableCell>
                  <TableCell width="25%">Imágenes / archivos</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {lista.map((d) => (
                  <TableRow key={clave(d)} selected={modificados.has(clave(d))}>
                    <TableCell padding="checkbox">
                      <Checkbox checked={d.entregado} disabled={!editable} onChange={(e) => cambiar(d, { entregado: e.target.checked })} />
                    </TableCell>
                    <TableCell>
                      {d.nombre} {d.obligatorio && <Chip size="small" label="Obligatorio" color="warning" variant="outlined" sx={{ ml: 1 }} />}
                      {d.usuarioModifica && (
                        <Typography variant="caption" color="text.secondary" display="block">
                          {d.usuarioModifica} · {fechaHora(d.fechaModificacion)}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <TextField size="small" fullWidth disabled={!editable} value={d.observacion ?? ''}
                        onChange={(e) => cambiar(d, { observacion: e.target.value })} />
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap alignItems="center">
                        {d.archivos.map((a) => (
                          <Chip key={a.id} size="small" variant="outlined"
                            icon={a.contentType === 'application/pdf' ? <PictureAsPdfIcon /> : <ImageIcon />}
                            label={a.nombreOriginal.length > 18 ? `${a.nombreOriginal.slice(0, 16)}…` : a.nombreOriginal}
                            onClick={() => verArchivoDocumento(expedienteId, a.id).catch(() => {
    // Manejo del error
  })}
                            onDelete={editable ? () => eliminar(a.id, a.nombreOriginal) : undefined} />
                        ))}
                        {editable && (
                          <Tooltip title="Subir imagen (JPG, PNG, WEBP) o PDF">
                            <IconButton size="small" color="primary" component="label" disabled={subiendo === clave(d)}>
                              <AddPhotoAlternateIcon fontSize="small" />
                              <input hidden type="file" accept="image/jpeg,image/png,image/webp,application/pdf"
                                onChange={(e) => { subir(d, e.target.files?.[0]); e.target.value = ''; }} />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Seccion>
        );
      })}
      {editable && (
        <Stack direction="row" justifyContent="flex-end">
          <Button variant="contained" startIcon={<SaveIcon />} onClick={guardar} disabled={guardando || modificados.size === 0}>
            Guardar documentos
          </Button>
        </Stack>
      )}
    </>
  );
};

export default DocumentosPanel;
