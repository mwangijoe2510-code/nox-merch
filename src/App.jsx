import { Suspense, lazy } from 'react'
const Studio = lazy(() => import('./pages/Studio.jsx'))

export default function App() {
  return (
    <Suspense fallback={<div className="route-fallback" style={{ background: '#0a0a0c', minHeight: '100svh' }} />}>
      <Studio />
    </Suspense>
  )
}
