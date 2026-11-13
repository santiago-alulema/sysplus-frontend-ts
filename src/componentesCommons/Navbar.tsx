// src/componentesCommons/Navbar.tsx
import { useState, MouseEvent } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Menu,
  MenuItem,
  Avatar,
  Box,
  Tooltip,
  Divider,
  ListItemIcon,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import LogoutRounded from "@mui/icons-material/LogoutRounded";
import KeyboardArrowDownRounded from "@mui/icons-material/KeyboardArrowDownRounded";
import { useColorMode } from "@/Context/ColorModeContext";
import { MARCA } from "@/helpers/TypeThemes";
import logoSysplus from "@/assets/images/marcas/sysplus_logo_oscuro.png";

interface NavbarProps {
  userName: string;
  onLogout: () => void;
  onToggleSidebar: () => void;
}

/** Iniciales para el avatar: "Adrián Méndez" -> "AM". */
const iniciales = (nombre: string) =>
  (nombre || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

const Navbar = ({ userName, onLogout, onToggleSidebar }: NavbarProps) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);
  const { esOscuro, alternarModo } = useColorMode();

  const handleMenuClick = (event: MouseEvent<HTMLElement>) => setAnchorEl(event.currentTarget);
  const handleClose = () => setAnchorEl(null);
  const handleLogout = () => {
    handleClose();
    onLogout();
  };

  return (
    <AppBar
      elevation={0}
      position="fixed"
      color="transparent"
      sx={{
        zIndex: (theme) => theme.zIndex.drawer + 1,
        maxHeight: 65,
        bgcolor: "var(--sp-cromo)",
        backgroundImage: "none",
        color: "#fff",
        boxShadow: "0 1px 0 rgba(255,255,255,0.06), 0 6px 20px rgba(0,0,0,0.18)",
        transition: "background-color .25s ease",
        // Línea de acento corporativa en el borde inferior
        "&::after": {
          content: '""',
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: "2px",
          background: `linear-gradient(90deg, ${MARCA.amarillo} 0%, ${MARCA.amarillo} 64px, rgba(247,231,51,0.25) 280px, transparent 70%)`,
        },
      }}
    >
      <Toolbar
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          px: { xs: 1, sm: 2, md: 2.5 },
          minHeight: 64,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          {/* Botón de menú SOLO en celular */}
          <IconButton
            color="inherit"
            edge="start"
            onClick={onToggleSidebar}
            aria-label="abrir menú"
            sx={{ ml: 0.5, display: { xs: "inline-flex", md: "none" } }}
          >
            <MenuIcon fontSize="small" />
          </IconButton>

          <Box component="img" src={logoSysplus} alt="SysPlus" sx={{ height: { xs: 26, sm: 30 }, display: "block" }} />
          <Box
            sx={{
              display: { xs: "none", sm: "inline-flex" },
              alignItems: "center",
              px: 0.9,
              height: 20,
              borderRadius: "6px",
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: ".04em",
              color: MARCA.tinta,
              bgcolor: MARCA.amarillo,
            }}
          >
            2.0
          </Box>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 0.5, sm: 1 } }}>
          <Tooltip title={esOscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"} arrow>
            <IconButton
              onClick={alternarModo}
              aria-label={esOscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              sx={{
                width: 38,
                height: 38,
                color: esOscuro ? MARCA.amarillo : "rgba(255,255,255,0.85)",
                border: "1px solid rgba(255,255,255,0.12)",
                transition: "transform .35s ease, background-color .2s ease, color .2s ease",
                "&:hover": { bgcolor: "rgba(255,255,255,0.08)", transform: "rotate(-20deg)" },
              }}
            >
              {esOscuro ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />}
            </IconButton>
          </Tooltip>

          <Divider orientation="vertical" flexItem sx={{ borderColor: "rgba(255,255,255,0.12)", my: 1.5, mx: 0.5 }} />

          <Box
            component="button"
            onClick={handleMenuClick}
            aria-haspopup="menu"
            aria-expanded={open}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              pl: 0.5,
              pr: { xs: 0.5, sm: 1 },
              py: 0.5,
              border: 0,
              borderRadius: 999,
              bgcolor: open ? "rgba(255,255,255,0.08)" : "transparent",
              color: "#fff",
              cursor: "pointer",
              font: "inherit",
              transition: "background-color .2s ease",
              "&:hover": { bgcolor: "rgba(255,255,255,0.08)" },
              "&:focus-visible": { outline: `2px solid ${MARCA.amarillo}`, outlineOffset: 2 },
            }}
          >
            <Avatar
              sx={{
                width: 32,
                height: 32,
                fontSize: 13,
                fontWeight: 700,
                bgcolor: MARCA.amarillo,
                color: MARCA.tinta,
              }}
            >
              {iniciales(userName)}
            </Avatar>
            <Typography
              sx={{
                display: { xs: "none", sm: "block" },
                fontSize: "0.82rem",
                fontWeight: 500,
                color: "#fff",
                maxWidth: 180,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {userName}
            </Typography>
            <KeyboardArrowDownRounded
              fontSize="small"
              sx={{
                display: { xs: "none", sm: "block" },
                opacity: 0.7,
                transition: "transform .2s ease",
                transform: open ? "rotate(180deg)" : "none",
              }}
            />
          </Box>

          <Menu
            anchorEl={anchorEl}
            open={open}
            onClose={handleClose}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
            PaperProps={{ sx: { mt: 1, minWidth: 220, borderRadius: 3 } }}
          >
            <Box sx={{ px: 2, pt: 1.25, pb: 1 }}>
              <Typography sx={{ fontSize: 12, color: "text.secondary" }}>Sesión iniciada como</Typography>
              <Typography sx={{ fontSize: 14, fontWeight: 600, color: "text.primary" }} noWrap>
                {userName}
              </Typography>
            </Box>
            <Divider />
            <MenuItem onClick={alternarModo} sx={{ mt: 0.5 }}>
              <ListItemIcon>
                {esOscuro ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />}
              </ListItemIcon>
              {esOscuro ? "Modo claro" : "Modo oscuro"}
            </MenuItem>
            <MenuItem onClick={handleLogout} sx={{ color: "error.main" }}>
              <ListItemIcon sx={{ color: "inherit" }}>
                <LogoutRounded fontSize="small" />
              </ListItemIcon>
              Cerrar sesión
            </MenuItem>
          </Menu>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
