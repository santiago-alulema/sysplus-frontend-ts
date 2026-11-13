import { Box, Stack, Typography } from '@mui/material';
import sukida from '../assets/images/marcas/sukida.png';
import motor1 from '../assets/images/marcas/motor1.png';
import mastermoto from '../assets/images/marcas/mastermoto.png';

const MARCAS = [
    { nombre: 'Sukida', logo: sukida },
    { nombre: 'Motor1', logo: motor1 },
    { nombre: 'MasterMoto', logo: mastermoto },
];

/**
 * Fila discreta con las marcas del grupo.
 * Tamaño reducido y sin animaciones para que el logo principal mande.
 */
const MarcasGrupo = ({ tono = 'oscuro', tamano = 44, alinear = 'center' }) => {
    const claro = tono === 'claro';
    const izquierda = alinear === 'left';
    return (
        <Box>
            <Typography
                sx={{
                    fontSize: 11,
                    letterSpacing: '0.18em',
                    textTransform: 'uppercase',
                    color: claro ? 'rgba(255,255,255,0.55)' : 'text.secondary',
                    mb: 1.5,
                    textAlign: izquierda ? 'left' : 'center',
                }}
            >
                Nuestras marcas
            </Typography>
            <Stack direction="row" spacing={3} justifyContent={izquierda ? 'flex-start' : 'center'}>
                {MARCAS.map((m) => (
                    <Stack key={m.nombre} alignItems="center" spacing={0.75}>
                        <Box
                            component="img"
                            src={m.logo}
                            alt={m.nombre}
                            sx={{
                                width: tamano,
                                height: tamano,
                                borderRadius: '50%',
                                boxShadow: claro
                                    ? '0 0 0 2px rgba(255,255,255,0.08)'
                                    : '0 0 0 1px rgba(0,0,0,0.06)',
                            }}
                        />
                        <Typography
                            sx={{
                                fontSize: 11,
                                color: claro ? 'rgba(255,255,255,0.6)' : 'text.secondary',
                            }}
                        >
                            {m.nombre}
                        </Typography>
                    </Stack>
                ))}
            </Stack>
        </Box>
    );
};

export default MarcasGrupo;
