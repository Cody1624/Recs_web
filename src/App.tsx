import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Header from '@components/Header'
import Footer from '@components/Footer'
import HomePage from '@pages/HomePage'

const ArticlesPage = lazy(() => import('@pages/ArticlesPage'))
const ArticleDetailPage = lazy(() => import('@pages/ArticleDetailPage'))
const DownloadPage = lazy(() => import('@pages/DownloadPage'))
const LegalPage = lazy(() => import('@pages/LegalPage'))

export default function App() {
    return <BrowserRouter>
        <Header />
        <main><Suspense fallback={<div className="route-loading" aria-label="Loading" />}><Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/articles" element={<ArticlesPage />} />
            <Route path="/articles/:slug" element={<ArticleDetailPage />} />
            <Route path="/download" element={<DownloadPage />} />
            <Route path="/app-privacy-policy" element={<LegalPage type="privacy" />} />
            <Route path="/terms-of-service" element={<LegalPage type="terms" />} />
        </Routes></Suspense></main>
        <Footer />
    </BrowserRouter>
}

