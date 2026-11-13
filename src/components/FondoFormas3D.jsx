import { Box } from '@mui/material';

/**
 * Fondo decorativo con formas "3D" en colores corporativos.
 * Todo es CSS (sin imágenes) para que cargue rápido y escale bien.
 */

const amarillo3D =
    'linear-gradient(140deg, #FFF8B0 0%, #F7E733 35%, #E2CC12 70%, #B39F00 100%)';
const relieve =
    'inset -10px -14px 22px rgba(0,0,0,0.28), inset 10px 10px 18px rgba(255,255,255,0.55), 0 24px 44px rgba(0,0,0,0.45)';

const esferaAmarilla =
    'radial-gradient(circle at 32% 28%, #FFFDE3 0%, #F7E733 32%, #D9C30B 62%, #8E7E00 100%)';
const esferaOscura =
    'radial-gradient(circle at 32% 28%, #5B626D 0%, #2A2F36 45%, #15181D 80%)';

// En móvil solo se dejan las formas marcadas con "movil" para no saturar la pantalla
const Forma = ({ sx, movil = false }) => (
    <Box
        aria-hidden
        sx={{ position: 'absolute', display: movil ? 'block' : { xs: 'none', md: 'block' }, ...sx }}
    />
);

const FondoFormas3D = () => (
    <Box aria-hidden sx={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
        {/* Halo de luz detrás de la tarjeta */}
        <Forma movil
            sx={{
                top: '50%', left: '50%', width: 720, height: 720,
                transform: 'translate(-50%, -50%)',
                background: 'radial-gradient(circle, rgba(247,231,51,0.16) 0%, transparent 62%)',
            }}
        />

        {/* Tubo superior izquierdo */}
        <Forma
            sx={{
                top: '9%', left: '-4%', width: 300, height: 74, borderRadius: 999,
                transform: 'rotate(-32deg)', background: amarillo3D, boxShadow: relieve,
            }}
        />

        {/* Anillo superior derecho */}
        <Forma
            sx={{
                top: '-6%', right: '6%', width: 230, height: 230, borderRadius: '50%',
                border: '34px solid #EAD41E',
                boxShadow:
                    'inset 6px 8px 14px rgba(255,255,255,0.45), inset -8px -10px 18px rgba(0,0,0,0.3), 6px 10px 18px rgba(255,255,255,0.18), 0 26px 50px rgba(0,0,0,0.5)',
                transform: 'rotate(18deg)',
            }}
        />

        {/* Esfera amarilla grande, abajo a la derecha */}
        <Forma
            sx={{
                bottom: '-9%', right: '-6%', width: 220, height: 220, borderRadius: '50%',
                background: esferaAmarilla, boxShadow: '0 30px 60px rgba(0,0,0,0.5)',
            }}
        />

        {/* Tubo inferior izquierdo */}
        <Forma
            sx={{
                bottom: '12%', left: '8%', width: 220, height: 62, borderRadius: 999,
                transform: 'rotate(24deg)', background: amarillo3D, boxShadow: relieve,
            }}
        />

        {/* Tubo que pasa detrás de la tarjeta: se ve difuminado a través del vidrio */}
        <Forma
            sx={{
                top: 'calc(50% - 250px)', left: 'calc(50% + 110px)', width: 230, height: 60, borderRadius: 999,
                transform: 'rotate(-28deg)', background: amarillo3D, boxShadow: relieve,
            }}
        />
        <Forma
            sx={{
                top: 'calc(50% + 150px)', left: 'calc(50% - 300px)', width: 120, height: 120, borderRadius: '50%',
                background: esferaAmarilla, boxShadow: '0 20px 40px rgba(0,0,0,0.45)',
            }}
        />

        {/* Esferas oscuras de acento */}
        <Forma movil
            sx={{
                top: '30%', right: '9%', width: 74, height: 74, borderRadius: '50%',
                background: esferaOscura, boxShadow: '0 16px 30px rgba(0,0,0,0.5)',
            }}
        />
        <Forma movil
            sx={{
                bottom: '26%', left: '3%', width: 46, height: 46, borderRadius: '50%',
                background: esferaAmarilla, boxShadow: '0 12px 22px rgba(0,0,0,0.45)',
            }}
        />
        <Forma movil
            sx={{
                top: '58%', right: '22%', width: 30, height: 30, borderRadius: '50%',
                background: esferaAmarilla, boxShadow: '0 10px 18px rgba(0,0,0,0.4)',
            }}
        />
    </Box>
);

export default FondoFormas3D;
