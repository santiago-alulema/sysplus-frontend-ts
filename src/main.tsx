import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'   // <-- importa BrowserRouter
import { AuthProvider } from '@/Context/AuthContext'
import './themes/global.css'
import { ColorModeProvider } from './Context/ColorModeContext'
import AppRoutes from './helpers/AppRoutes'
import { LocalizationProvider } from '@mui/x-date-pickers'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import dayjs from '@/utils/dayjs-setup'
import '@/config/axiosToken.config';
import { LoadingContextProvider } from './componentesCommons/LoadingContext'
createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <LocalizationProvider
      dateAdapter={AdapterDayjs}
      adapterLocale="es"
      dateLibInstance={dayjs}  // usa tu instancia con tz
    >
      <LoadingContextProvider>
    <BrowserRouter>                      
      <AuthProvider>
        <ColorModeProvider>
          <AppRoutes />
        </ColorModeProvider>
      </AuthProvider>
    </BrowserRouter>
    </LoadingContextProvider>
    </LocalizationProvider>
  </React.StrictMode>
)
