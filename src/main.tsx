import React from 'react'
import ReactDOM from 'react-dom/client'
const App = React.lazy(() => {
    if (location.pathname === '/') return import('./mobile/Directory.jsx')
    if (location.pathname === '/preview') return import('./mobile/Recs.jsx')
    return import('./App')
})

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <React.Suspense fallback={null}><App /></React.Suspense>
    </React.StrictMode>,
)
