import { Box, CssBaseline, Typography, ThemeProvider } from '@mui/material';
import { crearTema } from '@/helpers/TypeThemes';
import { useState } from 'react';
import login from '../assets/images/login.jpg';
import Login, { COLORES } from '../components/Login';
import UpdatePassword from '@/components/UpdatePassword';
import MarcasGrupo from '../components/MarcasGrupo';
import logoGrupo from '../assets/images/marcas/grupo1.png';
import FondoFormas3D from '../components/FondoFormas3D';

// El login tiene su propio diseño y siempre usa el tema claro,
// sin importar el modo elegido dentro del sistema.
const temaLogin = crearTema('light');

export const Index = () => (
    <ThemeProvider theme={temaLogin}>
        <IndexContenido />
    </ThemeProvider>
);

const IndexContenido = () => {
    const [usuario, setUsuario] = useState(null);

    // El cambio de contraseña obligatorio conserva su pantalla de siempre
    if (usuario?.DebeCambiarPassword) {
        return (
            <>
                <CssBaseline />
                <Box
                    className="sp-forzar-claro"
                    sx={{
                        minHeight: '100vh',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        backgroundImage: `linear-gradient(rgba(10,15,30,0.45), rgba(10,15,30,0.60)), url(${login})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                    }}
                >
                    <UpdatePassword usuario={usuario} setUsuario={setUsuario} />
                </Box>
            </>
        );
    }

    return (
        <>
            <CssBaseline />
            <Box className="sp-forzar-claro" sx={{ minHeight: '100vh', display: 'flex', backgroundColor: '#fff' }}>
                {/* ===== Panel de marca (solo escritorio) ===== */}
                <Box
                    sx={{
                        display: { xs: 'none', md: 'flex' },
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        width: '46%',
                        maxWidth: 640,
                        p: 6,
                        position: 'relative',
                        overflow: 'hidden',
                        color: '#fff',
                        backgroundColor: COLORES.tinta,
                        // Brillo muy tenue para que el fondo no sea plano
                        backgroundImage:
                            'radial-gradient(900px 500px at 15% 0%, rgba(255,255,255,0.06), transparent 60%)',
                    }}
                >
                    {/* Franja diagonal discreta: guiño al logo sin saturar */}
                    <Box
                        aria-hidden
                        sx={{
                            position: 'absolute',
                            right: -120,
                            bottom: -160,
                            width: 420,
                            height: 420,
                            transform: 'skewX(-18deg)',
                            background: `linear-gradient(180deg, transparent, ${COLORES.amarillo})`,
                            opacity: 0.07,
                        }}
                    />

                    <Box />

                    <Box sx={{ position: 'relative' }}>
                        <Box component="img" src={logoGrupo} alt="Grupo 1" sx={{ width: '72%', maxWidth: 360 }} />
                        <Typography sx={{ mt: 3, fontSize: 18, fontWeight: 500, color: 'rgba(255,255,255,0.92)' }}>
                            Plataforma corporativa SysPlus
                        </Typography>
                        <Typography sx={{ mt: 1, fontSize: 14, color: 'rgba(255,255,255,0.6)', maxWidth: 380 }}>
                            Compras, inventario, matriculación y cartera en un solo lugar.
                        </Typography>
                    </Box>

                    <Box sx={{ position: 'relative', alignSelf: 'flex-start' }}>
                        <MarcasGrupo tono="claro" tamano={44} alinear="left" />
                    </Box>
                </Box>

                {/* ===== Formulario: tarjeta de vidrio sobre formas 3D ===== */}
                <Box
                    sx={{
                        flex: 1,
                        position: 'relative',
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        px: { xs: 2.5, sm: 6 },
                        py: 6,
                        background: 'linear-gradient(160deg, #2E333B 0%, #1E2228 55%, #15181D 100%)',
                        boxShadow: { md: 'inset 1px 0 0 rgba(255,255,255,0.06)' },
                    }}
                >
                    <FondoFormas3D />

                    {/* En móvil el panel de Grupo 1 no se muestra: su logo va arriba */}
                    <Box
                        component="img"
                        src={logoGrupo}
                        alt="Grupo 1"
                        sx={{ display: { xs: 'block', md: 'none' }, height: 30, mb: 3, position: 'relative' }}
                    />

                    <Box
                        sx={{
                            position: 'relative',
                            width: '100%',
                            maxWidth: 400,
                            p: { xs: 3.5, sm: 4.5 },
                            borderRadius: '24px',
                            background:
                                'linear-gradient(145deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.07) 100%)',
                            backdropFilter: 'blur(22px) saturate(150%)',
                            WebkitBackdropFilter: 'blur(22px) saturate(150%)',
                            border: '1px solid rgba(255,255,255,0.22)',
                            // Relieve: luz arriba, sombra abajo y sombra proyectada
                            boxShadow:
                                'inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(0,0,0,0.25), inset 0 0 40px rgba(255,255,255,0.05), 0 30px 70px rgba(0,0,0,0.55)',
                        }}
                    >
                        <Login usuario={usuario} setUsuario={setUsuario} />
                    </Box>

                    <Box sx={{ display: { xs: 'block', md: 'none' }, mt: 4, position: 'relative' }}>
                        <MarcasGrupo tono="claro" tamano={36} />
                    </Box>
                </Box>
            </Box>
        </>
    );
};
