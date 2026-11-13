import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { crearTema, aplicarVariablesCss } from '@/helpers/TypeThemes';

export type ModoColor = 'light' | 'dark';

interface ColorModeContextValue {
    modo: ModoColor;
    esOscuro: boolean;
    alternarModo: () => void;
    setModo: (modo: ModoColor) => void;
}

const CLAVE = 'sysplus-modo-color';

const ColorModeContext = createContext<ColorModeContextValue>({
    modo: 'light',
    esOscuro: false,
    alternarModo: () => undefined,
    setModo: () => undefined,
});

/** Lee la preferencia guardada del usuario; si no hay, modo claro. */
const modoInicial = (): ModoColor => {
    try {
        const guardado = window.localStorage.getItem(CLAVE);
        if (guardado === 'light' || guardado === 'dark') return guardado;
    } catch {
        /* almacenamiento no disponible */
    }
    // Por defecto el sistema abre en modo claro
    return 'light';
};

export const ColorModeProvider = ({ children }: { children: ReactNode }) => {
    const [modo, setModoState] = useState<ModoColor>(modoInicial);

    const setModo = useCallback((nuevo: ModoColor) => {
        setModoState(nuevo);
        try {
            window.localStorage.setItem(CLAVE, nuevo);
        } catch {
            /* almacenamiento no disponible */
        }
    }, []);

    const alternarModo = useCallback(() => setModo(modo === 'dark' ? 'light' : 'dark'), [modo, setModo]);

    // Variables CSS (--sp-*) para el CSS global y estilos en línea
    useEffect(() => {
        aplicarVariablesCss(modo);
    }, [modo]);

    // Si el usuario cambia el modo en otra pestaña, se sincroniza aquí
    useEffect(() => {
        const alCambiar = (e: StorageEvent) => {
            if (e.key === CLAVE && (e.newValue === 'light' || e.newValue === 'dark')) {
                setModoState(e.newValue);
            }
        };
        window.addEventListener('storage', alCambiar);
        return () => window.removeEventListener('storage', alCambiar);
    }, []);

    const tema = useMemo(() => crearTema(modo), [modo]);
    const valor = useMemo(
        () => ({ modo, esOscuro: modo === 'dark', alternarModo, setModo }),
        [modo, alternarModo, setModo]
    );

    return (
        <ColorModeContext.Provider value={valor}>
            <ThemeProvider theme={tema}>
                <CssBaseline />
                {children}
            </ThemeProvider>
        </ColorModeContext.Provider>
    );
};

export const useColorMode = () => useContext(ColorModeContext);

export default ColorModeContext;
