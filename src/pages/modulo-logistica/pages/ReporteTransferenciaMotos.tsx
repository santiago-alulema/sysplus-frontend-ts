import { configureMicrofrontendAuth } from '@/CustomElements/auth/configureMicrofrontendAuth'
import React from 'react'

const ReporteTransferenciaMotos = () => {
  return (
    <>
            <mf-reporte-solicitudes ref={configureMicrofrontendAuth}/>
        </>
  )
}

export default ReporteTransferenciaMotos