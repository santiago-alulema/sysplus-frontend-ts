import { configureMicrofrontendAuth } from '@/CustomElements/auth/configureMicrofrontendAuth'
import React from 'react'

const MantenimientoTablasSolicitudes = () => {
  return (
    <div>
        <mf-mantenimiento-tablas ref={configureMicrofrontendAuth}/>
    </div>
  )
}

export default MantenimientoTablasSolicitudes