import { useEffect, useState } from 'react';
import type { PermisosCompras } from './models/compras.models';
import { obtenerMisPermisos } from './services/compras.service';

/** Permisos del usuario en el módulo de compras. null mientras carga. */
export const usePermisosCompras = () => {
  const [permisos, setPermisos] = useState<PermisosCompras | null>(null);
  useEffect(() => {
    obtenerMisPermisos()
      .then(setPermisos)
      .catch(() =>
        setPermisos({ usuario: '', esAdministrador: false, esContabilidad: false, gestionaContratos: false, grupos: [] })
      );
  }, []);
  return permisos;
};
