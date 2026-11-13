import { useState } from 'react';
import {
    Box,
    Typography,
    TextField,
    Button,
    IconButton,
    InputAdornment,
} from '@mui/material';
import { Visibility, VisibilityOff, PersonOutline, LockOutlined } from '@mui/icons-material';
import Usuario from '../Models/UsuarioLogin';
import { getLogin } from '../services/Service_Api_Login';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { showAlert } from '@/utils/modalAlerts';
import logoSysplus from '../assets/images/marcas/sysplus_logo_oscuro.png';

/** Colores de la identidad: el amarillo solo como acento. */
export const COLORES = {
    tinta: '#15181D',
    tintaSuave: '#2A2F36',
    amarillo: '#F7E733',
};

/** Campos blancos sobre el vidrio, como en la referencia. */
const estiloCampo = {
    '& .MuiOutlinedInput-root': {
        borderRadius: '10px',
        backgroundColor: 'rgba(255,255,255,0.94)',
        color: COLORES.tinta,
        fontSize: 15,
        '& fieldset': { borderColor: 'transparent' },
        '&:hover fieldset': { borderColor: 'rgba(247,231,51,0.6)' },
        '&.Mui-focused fieldset': { borderColor: COLORES.amarillo, borderWidth: 2 },
    },
    '& .MuiOutlinedInput-input': { py: 1.4 },
    '& input:-webkit-autofill': {
        WebkitBoxShadow: '0 0 0 100px #fff inset',
        WebkitTextFillColor: COLORES.tinta,
    },
};

const Etiqueta = ({ children, htmlFor }) => (
    <Typography
        component="label"
        htmlFor={htmlFor}
        sx={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'rgba(255,255,255,0.85)', mb: 0.75 }}
    >
        {children}
    </Typography>
);

const Login = ({ usuario, setUsuario }) => {
    const [user, setUser] = useState('');
    const [password, setPassword] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const Enter_System = async (e) => {
        e?.preventDefault?.();
        if (!user?.trim() || !password) return;

        Usuario.user = user;
        Usuario.password = password;

        try {
            setIsLoading(true);
            const result = await getLogin(Usuario);
            setUsuario(result);
            if (!result && !result?.debeCambiarPassword) {
                window.location.reload();
            }
            return result;
        } catch (error) {
            showAlert({
                title: 'Error',
                message: `Error: <strong>${error}</strong>.`,
                type: 'error',
                callBackFunction: false,
            });
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Box sx={{ width: '100%' }}>
            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3.5 }}>
                <Box component="img" src={logoSysplus} alt="SysPlus" sx={{ height: 54 }} />
            </Box>

            <Typography sx={{ fontSize: 24, fontWeight: 700, color: '#fff', lineHeight: 1.2 }}>
                Bienvenido
            </Typography>
            <Typography sx={{ fontSize: 14, color: 'rgba(255,255,255,0.65)', mt: 0.5, mb: 3 }}>
                Ingresa con tus credenciales.
            </Typography>

            <Box component="form" noValidate autoComplete="off" onSubmit={Enter_System}>
                <Etiqueta htmlFor="login-usuario">Usuario</Etiqueta>
                <TextField
                    id="login-usuario"
                    placeholder="tu.usuario"
                    fullWidth
                    autoFocus
                    value={user}
                    onChange={(e) => setUser(e.target.value)}
                    sx={{ ...estiloCampo, mb: 2.25 }}
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                <PersonOutline fontSize="small" sx={{ color: '#6B7280' }} />
                            </InputAdornment>
                        ),
                    }}
                />

                <Etiqueta htmlFor="login-password">Contraseña</Etiqueta>
                <TextField
                    id="login-password"
                    placeholder="Contraseña"
                    fullWidth
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    sx={estiloCampo}
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                <LockOutlined fontSize="small" sx={{ color: '#6B7280' }} />
                            </InputAdornment>
                        ),
                        endAdornment: (
                            <InputAdornment position="end">
                                <IconButton
                                    aria-label="mostrar u ocultar contraseña"
                                    onClick={() => setShowPass((s) => !s)}
                                    edge="end"
                                    size="small"
                                    tabIndex={-1}
                                >
                                    {showPass ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                                </IconButton>
                            </InputAdornment>
                        ),
                    }}
                />

                <Button
                    variant="contained"
                    fullWidth
                    type="submit"
                    disabled={!user?.trim() || !password || isLoading}
                    sx={{
                        mt: 3.5,
                        height: 46,
                        borderRadius: '10px',
                        fontWeight: 700,
                        fontSize: 15,
                        textTransform: 'none',
                        backgroundColor: COLORES.amarillo,
                        color: COLORES.tinta,
                        boxShadow: '0 10px 24px rgba(247,231,51,0.25), inset 0 -2px 0 rgba(0,0,0,0.12)',
                        '&:hover': { backgroundColor: '#FFF05A', boxShadow: '0 12px 28px rgba(247,231,51,0.35)' },
                        '&:focus-visible': { outline: '3px solid #fff', outlineOffset: 2 },
                        '&.Mui-disabled': {
                            backgroundColor: 'rgba(255,255,255,0.12)',
                            color: 'rgba(255,255,255,0.45)',
                            boxShadow: 'none',
                        },
                    }}
                >
                    {isLoading ? 'Ingresando…' : 'Ingresar'}
                </Button>
            </Box>

            <Typography sx={{ fontSize: 12, color: 'rgba(255,255,255,0.45)', textAlign: 'center', mt: 3.5 }}>
                SysPlus · Versión 2.0
            </Typography>

            <ToastContainer />
        </Box>
    );
};

export default Login;
