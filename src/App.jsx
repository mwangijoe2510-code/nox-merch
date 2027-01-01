import { Suspense, lazy } from 'react'
import { useLocation } from 'react-router-dom'
const Studio = lazy(() => import('./pages/Studio.jsx'))
// the owner's panel is its own chunk: shoppers never download it
const Admin = lazy(() => import('./admin/Admin.jsx'))

export default function App() {
  const { pathname } = useLocation()
  const admin = /^\/admin(\/|$)/.test(pathname)
  return (
    <Suspense fallback={<div className="route-fallback" style={{ background: '#0a0a0c', minHeight: '100svh' }} />}>
      {admin ? <Admin /> : <Studio />}
    </Suspense>
  )
}
