import { useCallback, useEffect, useMemo, useState } from 'react';
import { Badge, Box, Tab, Tabs } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import BasePage from '@/componentesCommons/BasePage';
import CustomDataGridTs from '@/componentesCommons/DataGridCommon/CustomDataGridTs';
import CustomModalTs from '@/componentesCommons/CustomModalTs';
import type { IActionConfig } from '@/componentesCommons/DataGridCommon/IActionConfig';
import type { EstadoOrdenCompra, OrdenCompraListado } from './models/compras.models';
import { obtenerBandejaAprobador } from './services/compras.service';
import { columnasOrdenCompra } from './configs/columnasOrdenCompra';
import DetalleOrdenCompra from './components/DetalleOrdenCompra';

const PESTANIAS: { estado: EstadoOrdenCompra; titulo: string }[] = [
  { estado: 'PENDIENTE', titulo: 'Pendientes' },
  { estado: 'APROBADA', titulo: 'Aprobadas por mí' },
  { estado: 'RECHAZADA', titulo: 'Rechazadas por mí' }
];

const BandejaAprobacionComprasPage = () => {
  const [pestania, setPestania] = useState<EstadoOrdenCompra>('PENDIENTE');
  const [ordenes, setOrdenes] = useState<OrdenCompraListado[]>([]);
  const [totalPendientes, setTotalPendientes] = useState(0);
  const [ordenSeleccionada, setOrdenSeleccionada] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    try {
      const lista = await obtenerBandejaAprobador(pestania);
      setOrdenes(lista);
      if (pestania === 'PENDIENTE') {
        setTotalPendientes(lista.length);
      } else {
        const pendientes = await obtenerBandejaAprobador('PENDIENTE');
        setTotalPendientes(pendientes.length);
      }
    } catch {
      // El interceptor ya mostró el error.
    }
  }, [pestania]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const columnas = useMemo(
    () => columnasOrdenCompra('aprobador', pestania !== 'PENDIENTE'),
    [pestania]
  );

  const acciones: IActionConfig<OrdenCompraListado>[] = [
    {
      tooltip: pestania === 'PENDIENTE' ? 'Revisar' : 'Ver detalle',
      icon: <VisibilityIcon />,
      sizeIcon: 'small',
      typeInput: 'icon',
      onClick: (row) => setOrdenSeleccionada(row.id)
    }
  ];

  return (
    <BasePage title="Aprobación de compras">
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs value={pestania} onChange={(_, valor: EstadoOrdenCompra) => setPestania(valor)}>
          {PESTANIAS.map((p) => (
            <Tab
              key={p.estado}
              value={p.estado}
              label={
                p.estado === 'PENDIENTE' ? (
                  <Badge color="warning" badgeContent={totalPendientes} max={99} sx={{ pr: 1.5 }}>
                    {p.titulo}
                  </Badge>
                ) : (
                  p.titulo
                )
              }
            />
          ))}
        </Tabs>
      </Box>

      <CustomDataGridTs
        key={pestania}
        gridId={`gridBandejaCompras-${pestania}`}
        rows={ordenes}
        columns={columnas}
        actions={acciones}
        getRowId={(row: OrdenCompraListado) => row.id}
        searchLabel="Buscar"
        titleEmptyTable={
          pestania === 'PENDIENTE' ? 'No tiene órdenes pendientes de aprobación' : 'No hay órdenes en esta pestaña'
        }
      />

      <CustomModalTs
        open={!!ordenSeleccionada}
        handleClose={() => setOrdenSeleccionada(null)}
        width="90%"
        height="95vh"
      >
        {ordenSeleccionada && <DetalleOrdenCompra ordenId={ordenSeleccionada} onCambio={cargar} />}
      </CustomModalTs>
    </BasePage>
  );
};

export default BandejaAprobacionComprasPage;
