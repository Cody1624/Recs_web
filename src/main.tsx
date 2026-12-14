import Skeleton from './Skeleton'
import React from 'react'
import ReactDOM from 'react-dom/client'
const App = React.lazy(() => {
    const path = location.pathname.replace(/\/$/, '')
    const publicPage = /^\/(guides|articles|restaurant)(\/[^/]+)?$/.test(path)
    if (!path || path === '/download' || (publicPage && path !== '/articles/manage')) return import('./mobile/Directory.jsx')
    if (location.pathname === '/preview') return import('./mobile/Recs.jsx')
    return import('./App')
})

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <React.Suspense fallback={<Skeleton page/>}><App /></React.Suspense>
    </React.StrictMode>,
)
