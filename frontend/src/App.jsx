import { Navigate, Route, Routes } from 'react-router-dom'
import { rutaInicio, useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import Login from './pages/Login'
import Registro from './pages/Registro'
import NoEncontrado from './pages/NoEncontrado'
import Transparencia from './pages/Transparencia'
import Mapa from './pages/ciudadano/Mapa'
import NuevoReporte from './pages/ciudadano/NuevoReporte'
import MisReportes from './pages/ciudadano/MisReportes'
import MiReporteDetalle from './pages/ciudadano/MiReporteDetalle'
import Dashboard from './pages/municipio/Dashboard'
import Reportes from './pages/municipio/Reportes'
import ReporteDetalle from './pages/municipio/ReporteDetalle'
import MapaGeneral from './pages/municipio/MapaGeneral'
import AdminTipos from './pages/admin/AdminTipos'
import AdminUsuarios from './pages/admin/AdminUsuarios'
import AdminMunicipios from './pages/admin/AdminMunicipios'

function Inicio() {
  const { autenticado, rol } = useAuth()
  return <Navigate to={autenticado ? rutaInicio(rol) : '/login'} replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />

      {/* Públicas */}
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Registro />} />
      <Route path="/transparencia" element={<Transparencia />} />

      {/* Ciudadano */}
      <Route element={<ProtectedRoute rol="CIUDADANO" />}>
        <Route element={<Layout />}>
          <Route path="/mapa" element={<Mapa />} />
          <Route path="/nuevo-reporte" element={<NuevoReporte />} />
          <Route path="/mis-reportes" element={<MisReportes />} />
          <Route path="/mis-reportes/:id" element={<MiReporteDetalle />} />
        </Route>
      </Route>

      {/* Municipio */}
      <Route element={<ProtectedRoute rol="MUNICIPIO" />}>
        <Route element={<Layout />}>
          <Route path="/panel" element={<Dashboard />} />
          <Route path="/panel/reportes" element={<Reportes />} />
          <Route path="/panel/reportes/:id" element={<ReporteDetalle />} />
          <Route path="/panel/mapa" element={<MapaGeneral />} />
        </Route>
      </Route>

      {/* SuperAdmin: todos los municipios y los catálogos */}
      <Route element={<ProtectedRoute rol="SUPERADMIN" />}>
        <Route element={<Layout />}>
          <Route path="/admin" element={<Navigate to="/admin/municipios" replace />} />
          <Route path="/admin/municipios" element={<AdminMunicipios />} />
          <Route path="/admin/reportes" element={<Reportes />} />
          <Route path="/admin/reportes/:id" element={<ReporteDetalle />} />
          <Route path="/admin/mapa" element={<MapaGeneral />} />
          <Route path="/admin/tipos" element={<AdminTipos />} />
          <Route path="/admin/usuarios" element={<AdminUsuarios />} />
        </Route>
      </Route>

      <Route path="*" element={<NoEncontrado />} />
    </Routes>
  )
}
