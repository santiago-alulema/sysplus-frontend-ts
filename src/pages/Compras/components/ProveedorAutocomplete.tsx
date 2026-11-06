import { useEffect, useState } from 'react';
import { Autocomplete, TextField } from '@mui/material';
import { showAlert } from '@/utils/modalAlerts';
import type { ProveedorErp } from '../models/compras.models';
import { buscarProveedores, mensajeError } from '../services/compras.service';

interface Props {
  value: ProveedorErp | null;
  onChange: (proveedor: ProveedorErp | null) => void;
  error?: boolean;
  helperText?: string;
  disabled?: boolean;
}

export const etiquetaProveedor = (p: ProveedorErp) => (p.ruc ? `${p.nombre} — ${p.ruc}` : p.nombre);

/** Buscador de proveedores de OpenBravo con debounce (mínimo 3 caracteres). */
const ProveedorAutocomplete = ({ value, onChange, error, helperText, disabled }: Props) => {
  const [opciones, setOpciones] = useState<ProveedorErp[]>([]);
  const [texto, setTexto] = useState('');
  const [buscando, setBuscando] = useState(false);

  useEffect(() => {
    const filtro = texto.trim();
    if (filtro.length < 3 || (value && texto === etiquetaProveedor(value))) return;

    let vigente = true;
    const timer = setTimeout(async () => {
      try {
        setBuscando(true);
        const resultado = await buscarProveedores(filtro);
        if (vigente) setOpciones(resultado);
      } catch (e) {
        if (vigente) showAlert({ title: 'Proveedores', message: mensajeError(e), type: 'error' });
      } finally {
        if (vigente) setBuscando(false);
      }
    }, 400);
    return () => {
      vigente = false;
      clearTimeout(timer);
    };
  }, [texto, value]);

  return (
    <Autocomplete
      options={opciones}
      value={value}
      loading={buscando}
      disabled={disabled}
      filterOptions={(x) => x}
      getOptionLabel={etiquetaProveedor}
      isOptionEqualToValue={(a, b) => a.id === b.id}
      noOptionsText={texto.trim().length < 3 ? 'Escriba al menos 3 caracteres' : 'Sin resultados'}
      onChange={(_, v) => onChange(v)}
      onInputChange={(_, v) => setTexto(v)}
      renderInput={(params) => (
        <TextField
          {...params}
          label="Proveedor (nombre o RUC) *"
          error={error}
          helperText={helperText ?? 'Proveedores registrados en OpenBravo'}
        />
      )}
    />
  );
};

export default ProveedorAutocomplete;
