import { createTheme, alpha } from "@mui/material/styles";

/* =====================================================================
 *  Identidad visual SysPlus · Grupo 1
 *  - Tinta (casi negro) + amarillo corporativo como acento.
 *  - Dos modos: claro y oscuro. Los colores de cada modo viven aquí
 *    y se publican también como variables CSS (--sp-*) para el CSS global
 *    y para estilos en línea (ej. DevExpress Grid).
 * ===================================================================== */

export const MARCA = {
  tinta: "#15181D",
  tintaSuave: "#2A2F36",
  amarillo: "#F7E733",
  amarilloHover: "#FFF05A",
  amarilloProfundo: "#E2CC12",
  /** Amarillo legible sobre fondo blanco (texto/enlaces). */
  amarilloTexto: "#7A6C00",
};

export const TOKENS = {
  light: {
    fondo: "#F4F5F7",
    superficie: "#FFFFFF",
    superficie2: "#F8F9FA",
    borde: "#E3E6EA",
    bordeSuave: "#EDF0F2",
    texto: "#15181D",
    textoSuave: "#5F6670",
    textoTenue: "#8A9099",
    hover: "rgba(21,24,29,0.04)",
    seleccion: "rgba(247,231,51,0.20)",
    sombra: "0 1px 2px rgba(16,18,22,0.04), 0 4px 16px rgba(16,18,22,0.06)",
    // "Cromo": barra superior y menú lateral (siempre oscuros, como el login)
    cromo: "#15181D",
    cromoBorde: "rgba(255,255,255,0.06)",
  },
  dark: {
    fondo: "#0E1013",
    superficie: "#171A1F",
    superficie2: "#1C2026",
    borde: "#2A2F36",
    bordeSuave: "#23272D",
    texto: "#ECEEF1",
    textoSuave: "#A3AAB4",
    textoTenue: "#737A84",
    hover: "rgba(255,255,255,0.04)",
    seleccion: "rgba(247,231,51,0.12)",
    sombra: "0 1px 2px rgba(0,0,0,0.30), 0 8px 24px rgba(0,0,0,0.35)",
    cromo: "#121418",
    cromoBorde: "rgba(255,255,255,0.07)",
  },
};

/** Publica los tokens del modo como variables CSS en <html>. */
export const aplicarVariablesCss = (modo) => {
  if (typeof document === "undefined") return;
  const t = TOKENS[modo];
  const raiz = document.documentElement;
  raiz.setAttribute("data-theme", modo);
  raiz.style.colorScheme = modo;
  raiz.style.backgroundColor = t.fondo;
  const vars = {
    "--sp-fondo": t.fondo,
    "--sp-superficie": t.superficie,
    "--sp-superficie-2": t.superficie2,
    "--sp-borde": t.borde,
    "--sp-borde-suave": t.bordeSuave,
    "--sp-texto": t.texto,
    "--sp-texto-suave": t.textoSuave,
    "--sp-texto-tenue": t.textoTenue,
    "--sp-hover": t.hover,
    "--sp-seleccion": t.seleccion,
    "--sp-sombra": t.sombra,
    "--sp-cromo": t.cromo,
    "--sp-amarillo": MARCA.amarillo,
    "--sp-tinta": MARCA.tinta,
    "--sp-acento": modo === "dark" ? MARCA.amarillo : MARCA.tinta,
  };
  Object.entries(vars).forEach(([k, v]) => raiz.style.setProperty(k, v));
};

/** Crea el tema MUI para el modo indicado ('light' | 'dark'). */
export const crearTema = (modo = "light") => {
  const oscuro = modo === "dark";
  const t = TOKENS[modo];

  const primario = oscuro
    ? { main: MARCA.amarillo, light: MARCA.amarilloHover, dark: MARCA.amarilloProfundo, contrastText: MARCA.tinta }
    : { main: MARCA.tinta, light: MARCA.tintaSuave, dark: "#000000", contrastText: "#FFFFFF" };

  const secundario = oscuro
    ? { main: "#3A4048", light: "#4A515A", dark: "#2A2F36", contrastText: "#FFFFFF" }
    : { main: "#5F6670", light: "#7A818B", dark: "#474D55", contrastText: "#FFFFFF" };

  const tema = createTheme({
    palette: {
      mode: modo,
      primary: primario,
      secondary: secundario,
      marca: MARCA,
      background: { default: t.fondo, paper: t.superficie },
      text: { primary: t.texto, secondary: t.textoSuave, disabled: t.textoTenue },
      divider: t.borde,
      action: {
        hover: t.hover,
        selected: t.seleccion,
        focus: alpha(MARCA.amarillo, 0.24),
      },
    },
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: '"Inter", "Segoe UI", Arial, sans-serif',
      h1: { fontWeight: 700, fontSize: "2rem", letterSpacing: "-.035em" },
      h2: { fontWeight: 700, fontSize: "1.65rem", letterSpacing: "-.025em" },
      h3: { fontWeight: 650, fontSize: "1.35rem" },
      h4: { fontWeight: 650, fontSize: "1.15rem" },
      h5: { fontWeight: 650, fontSize: "1.05rem" },
      h6: { fontWeight: 650, fontSize: ".98rem" },
      subtitle1: { fontWeight: 600 },
      body1: { fontSize: ".925rem", lineHeight: 1.55 },
      body2: { fontSize: ".85rem", lineHeight: 1.5 },
      button: { fontWeight: 600, letterSpacing: 0 },
    },
  });

  // Colores de botón por "color" (primary por defecto). Se mantiene el
  // comportamiento previo: todo botón sin variante se ve relleno.
  const relleno = (color = "primary") => {
    const p = tema.palette[color] ?? tema.palette.primary;
    return {
      backgroundColor: p.main,
      color: p.contrastText,
      "&:hover": {
        backgroundColor: color === "primary" ? primario.light : p.dark,
        color: p.contrastText,
        boxShadow: oscuro ? "0 6px 18px rgba(247,231,51,0.18)" : "0 4px 14px rgba(21,24,29,0.18)",
      },
    };
  };

  tema.sysplus = { ...t, marca: MARCA, modo };

  tema.components = {
    MuiCssBaseline: {
      styleOverrides: {
        html: { colorScheme: modo },
        body: {
          backgroundColor: t.fondo,
          color: t.texto,
          transition: "background-color .25s ease, color .25s ease",
        },
        "::selection": { backgroundColor: alpha(MARCA.amarillo, 0.45), color: MARCA.tinta },
        "*::-webkit-scrollbar": { width: 10, height: 10 },
        "*::-webkit-scrollbar-thumb": {
          backgroundColor: oscuro ? "rgba(255,255,255,0.14)" : "rgba(21,24,29,0.18)",
          borderRadius: 8,
          border: `2px solid transparent`,
          backgroundClip: "content-box",
        },
        "*::-webkit-scrollbar-track": { background: "transparent" },
      },
    },

    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: ({ ownerState }) => ({
          borderRadius: 9,
          padding: "8px 16px",
          minHeight: 36,
          fontWeight: 600,
          boxShadow: "none",
          textTransform: "none",
          transition: "background-color .2s ease, box-shadow .2s ease, color .2s ease",
          ...(ownerState.variant !== "outlined" &&
            ownerState.color !== "inherit" &&
            relleno(ownerState.color)),
          "&:focus-visible": {
            outline: `3px solid ${alpha(MARCA.amarillo, 0.7)}`,
            outlineOffset: 2,
          },
          "&.Mui-disabled": {
            backgroundColor: oscuro ? "rgba(255,255,255,0.08)" : "rgba(21,24,29,0.08)",
            color: t.textoTenue,
            borderColor: "transparent",
          },
        }),
        outlined: {
          backgroundColor: "transparent",
          color: t.texto,
          borderColor: t.borde,
          "&:hover": {
            backgroundColor: t.hover,
            color: t.texto,
            borderColor: oscuro ? MARCA.amarillo : MARCA.tinta,
          },
        },
      },
    },

    MuiIconButton: {
      styleOverrides: {
        root: {
          "&:focus-visible": { outline: `2px solid ${alpha(MARCA.amarillo, 0.7)}`, outlineOffset: 1 },
        },
      },
    },

    MuiTypography: { styleOverrides: { root: { color: "inherit" } } },

    MuiLink: {
      styleOverrides: {
        root: { color: oscuro ? MARCA.amarillo : t.texto, textDecorationColor: alpha(MARCA.amarillo, 0.8) },
      },
    },

    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: "none" },
        rounded: { borderRadius: 12 },
        elevation1: { boxShadow: t.sombra },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          border: `1px solid ${t.borde}`,
          borderRadius: 14,
          boxShadow: t.sombra,
          backgroundImage: "none",
        },
      },
    },
    MuiCardHeader: { styleOverrides: { root: { padding: "18px 20px" }, title: { fontWeight: 650 } } },
    MuiCardContent: { styleOverrides: { root: { padding: 20, "&:last-child": { paddingBottom: 20 } } } },

    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 9,
          backgroundColor: oscuro ? t.superficie2 : "#FFFFFF",
          "& .MuiOutlinedInput-notchedOutline": { borderColor: t.borde },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: oscuro ? "#4A515A" : "#B7BDC5" },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: oscuro ? MARCA.amarillo : MARCA.tinta,
            borderWidth: 1.5,
          },
          "& input:-webkit-autofill": {
            WebkitBoxShadow: `0 0 0 100px ${oscuro ? t.superficie2 : "#FFFFFF"} inset`,
            WebkitTextFillColor: t.texto,
          },
        },
        input: { paddingTop: 11, paddingBottom: 11 },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: { color: t.textoSuave, "&.Mui-focused": { color: oscuro ? MARCA.amarillo : MARCA.tinta } },
      },
    },
    MuiSelect: {
      defaultProps: { size: "small" },
      styleOverrides: {
        select: { fontSize: "13px", padding: "8px 12px", minHeight: "20px" },
        icon: { fontSize: "19px", color: t.textoSuave },
      },
    },
    MuiAutocomplete: {
      styleOverrides: {
        root: {
          "& .MuiAutocomplete-inputRoot": {
            height: "36px !important",
            minHeight: "45px !important",
            padding: "0 8px !important",
          },
          "& .MuiAutocomplete-input": { padding: "0 4px !important", fontSize: "13px" },
          "& .MuiInputLabel-root": { fontSize: "12px", top: "7px" },
          "& .MuiInputLabel-shrink": { top: 0 },
        },
        paper: { border: `1px solid ${t.borde}`, boxShadow: t.sombra },
        option: {
          '&[aria-selected="true"]': { backgroundColor: `${t.seleccion} !important` },
        },
      },
    },
    MuiMenu: { styleOverrides: { paper: { border: `1px solid ${t.borde}`, boxShadow: t.sombra } } },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          fontSize: ".875rem",
          "&.Mui-selected, &.Mui-selected:hover": { backgroundColor: t.seleccion },
        },
      },
    },

    MuiCheckbox: { styleOverrides: { root: { "&.Mui-checked": { color: oscuro ? MARCA.amarillo : MARCA.tinta } } } },
    MuiRadio: { styleOverrides: { root: { "&.Mui-checked": { color: oscuro ? MARCA.amarillo : MARCA.tinta } } } },
    MuiSwitch: {
      styleOverrides: {
        switchBase: {
          "&.Mui-checked": { color: MARCA.amarillo },
          "&.Mui-checked + .MuiSwitch-track": { backgroundColor: MARCA.amarilloProfundo, opacity: 0.7 },
        },
      },
    },

    MuiTableContainer: { styleOverrides: { root: { border: `1px solid ${t.borde}`, borderRadius: 14 } } },
    MuiTableCell: {
      styleOverrides: {
        root: { borderBottom: `1px solid ${t.bordeSuave}`, padding: "10px 14px", fontSize: ".825rem" },
        head: {
          backgroundColor: t.superficie,
          color: t.texto,
          fontWeight: 700,
          fontSize: ".75rem",
          letterSpacing: ".025em",
        },
      },
    },
    MuiTableRow: { styleOverrides: { root: { "&.MuiTableRow-hover:hover": { backgroundColor: t.hover } } } },

    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 16,
          border: oscuro ? `1px solid ${t.borde}` : "none",
          boxShadow: oscuro ? "0 24px 80px rgba(0,0,0,.6)" : "0 20px 70px rgba(16,18,22,.18)",
        },
      },
    },
    MuiDialogTitle: { styleOverrides: { root: { fontWeight: 700, fontSize: "1.075rem", padding: "20px 24px 12px" } } },
    MuiBackdrop: {
      styleOverrides: { root: { "&:not(.MuiBackdrop-invisible)": { backgroundColor: "rgba(10,12,15,0.55)", backdropFilter: "blur(2px)" } } },
    },

    MuiChip: { styleOverrides: { root: { borderRadius: 7, fontWeight: 600 } } },

    MuiTabs: {
      styleOverrides: {
        indicator: { height: 3, borderRadius: 3, backgroundColor: oscuro ? MARCA.amarillo : MARCA.tinta },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 600,
          minHeight: 44,
          color: t.textoSuave,
          "&.Mui-selected": { color: t.texto },
        },
      },
    },

    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          borderRadius: 7,
          fontSize: ".75rem",
          backgroundColor: oscuro ? "#2A2F36" : MARCA.tinta,
          color: "#FFFFFF",
        },
        arrow: { color: oscuro ? "#2A2F36" : MARCA.tinta },
      },
    },

    MuiLinearProgress: {
      styleOverrides: {
        // Solo el color primario usa la marca; warning/error/success conservan su color
        colorPrimary: { backgroundColor: alpha(MARCA.amarillo, 0.2) },
        barColorPrimary: { backgroundColor: oscuro ? MARCA.amarillo : MARCA.tinta },
      },
    },
    MuiCircularProgress: { styleOverrides: { colorPrimary: { color: oscuro ? MARCA.amarillo : MARCA.tinta } } },

    MuiDivider: { styleOverrides: { root: { borderColor: t.borde } } },
    MuiAlert: { styleOverrides: { root: { borderRadius: 10 } } },
  };

  return tema;
};

// Compatibilidad: quien importe el tema por defecto obtiene el modo claro.
const theme = crearTema("light");
export default theme;
