import './index.css'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Header from '@components/Header'
import Footer from '@components/Footer'
import HomePage from '@pages/HomePage'

const ArticlesPage = lazy(() => import('@pages/ArticlesPage'))
const ArticleAdminPage = lazy(() => import('@pages/ArticleAdminPage'))
const ArticleDetailPage = lazy(() => import('@pages/ArticleDetailPage'))
const DownloadPage = lazy(() => import('@pages/DownloadPage'))
const LegalPage = lazy(() => import('@pages/LegalPage'))
const ProfilePage = lazy(() => import('@pages/ProfilePage'))
const RestaurantPage = lazy(() => import('@pages/RestaurantPage'))

export default function App() {
    return <BrowserRouter>
        <Header />
        <main><Suspense fallback={<div className="route-loading" aria-label="Loading" />}><Routes>
            <Route path="/about" element={<HomePage />} />
            <Route path="/articles" element={<ArticlesPage />} />
            <Route path="/articles/manage" element={<ArticleAdminPage />} />
            <Route path="/articles/:slug" element={<ArticleDetailPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/profile/:username" element={<ProfilePage />} />
            <Route path="/restaurant" element={<RestaurantPage />} />
            <Route path="/restaurant/:slug" element={<RestaurantPage />} />
            <Route path="/download" element={<DownloadPage />} />
            <Route path="/app-privacy-policy" element={<LegalPage type="privacy" />} />
            <Route path="/terms-of-service" element={<LegalPage type="terms" />} />
        </Routes></Suspense></main>
        <Footer />
    </BrowserRouter>
}

