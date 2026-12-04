import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Box, CircularProgress, Stack, Tab, Tabs, Typography } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import BasePage from '@/componentesCommons/BasePage';
import CustomDataGridTs from '@/componentesCommons/DataGridCommon/CustomDataGridTs';
import CustomModalTs from '@/componentesCommons/CustomModalTs';
import type { IActionConfig } from '@/componentesCommons/DataGridCommon/IActionConfig';
import type { FiltroContabilidad, OrdenCompraListado } from './models/compras.models';
import { obtenerOrdenesContabilidad } from './services/compras.service';
import { columnasOrdenCompra } from './configs/columnasOrdenCompra';
import { formatearMoneda } from './configs/formatos';
import DetalleOrdenCompra from './components/DetalleOrdenCompra';
import PresupuestosPanel from './components/PresupuestosPanel';
import { usePermisosCompras } from './hooks';

const PESTANIAS: { filtro: FiltroContabilidad; titulo: string }[] = [
  { filtro: 'FACTURADAS', titulo: 'Facturadas' },
  { filtro: 'POR_FACTURAR', titulo: 'Aprobadas sin factura' },
  { filtro: 'TODAS', titulo: 'Todas las aprobadas' }
];

const ContabilidadComprasPage = () => {
  const permisos = usePermisosCompras();
  const [filtro, setFiltro] = useState<FiltroContabilidad>('FACTURADAS');
  const [verPresupuestos, setVerPresupuestos] = useState(false);
  const [ordenes, setOrdenes] = useState<OrdenCompraListado[]>([]);
  const [ordenSeleccionada, setOrdenSeleccionada] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    try {
      setOrdenes(await obtenerOrdenesContabilidad(filtro));
    } catch {
      setOrdenes([]);
    }
  }, [filtro]);

  useEffect(() => {
    if (permisos?.esContabilidad) cargar();
  }, [cargar, permisos]);

  const columnas = useMemo(() => columnasOrdenCompra('contabilidad'), []);
  const total = useMemo(() => ordenes.reduce((s, o) => s + o.monto, 0), [ordenes]);

  const acciones: IActionConfig<OrdenCompraListado>[] = [
    {
      tooltip: 'Ver orden y factura',
      icon: <VisibilityIcon />,
      sizeIcon: 'small',
      typeInput: 'icon',
      onClick: (row) => setOrdenSeleccionada(row.id)
    }
  ];

  if (!permisos) {
    return (
      <BasePage title="Compras - Contabilidad">
        <Box display="flex" justifyContent="center" p={4}>
          <CircularProgress />
        </Box>
      </BasePage>
    );
  }

  if (!permisos.esContabilidad) {
    return (
      <BasePage title="Compras - Contabilidad">
        <Alert severity="warning">
          Esta pantalla es solo para usuarios de un grupo de Contabilidad o administradores de compras.
        </Alert>
      </BasePage>
    );
  }

  return (
    <BasePage title="Compras - Contabilidad">
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs
          value={verPresupuestos ? 'PRESUPUESTOS' : filtro}
          onChange={(_, v: FiltroContabilidad | 'PRESUPUESTOS') => {
            setVerPresupuestos(v === 'PRESUPUESTOS');
            if (v !== 'PRESUPUESTOS') setFiltro(v);
          }}
        >
          {PESTANIAS.map((p) => (
            <Tab key={p.filtro} value={p.filtro} label={p.titulo} />
          ))}
          <Tab value="PRESUPUESTOS" label="Presupuestos" />
        </Tabs>
      </Box>

      {verPresupuestos ? (
        <PresupuestosPanel editable={false} />
      ) : (
        <>

      <Stack direction="row" spacing={3} mb={2}>
        <Typography variant="body2" color="text.secondary">
          Órdenes: <b>{ordenes.length}</b>
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Total: <b>{formatearMoneda(total)}</b>
        </Typography>
      </Stack>

      <CustomDataGridTs
        key={filtro}
        gridId={`gridContabilidadCompras-${filtro}`}
        rows={ordenes}
        columns={columnas}
        actions={acciones}
        getRowId={(row: OrdenCompraListado) => row.id}
        searchLabel="Buscar"
        titleEmptyTable="No hay órdenes en esta pestaña"
      />
        </>
      )}

      <CustomModalTs open={!!ordenSeleccionada} handleClose={() => setOrdenSeleccionada(null)} width="90%" height="95vh">
        {ordenSeleccionada && <DetalleOrdenCompra ordenId={ordenSeleccionada} onCambio={cargar} />}
      </CustomModalTs>
    </BasePage>
  );
};

export default ContabilidadComprasPage;
