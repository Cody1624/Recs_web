import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { fetchArticles } from '@services/api'
import type { PaginatedArticles } from '@models'
import Seo from '@components/Seo'

const formatDate = (value: string) => new Intl.DateTimeFormat('en-PH', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(value))

function ArticleSkeleton() {
    return <div className="article-grid article-skeletons" aria-hidden="true">{[1,2,3,4,5,6].map(item => <div className="article-skeleton" key={item}><i /><span /><b /></div>)}</div>
}

export default function ArticlesPage() {
    const [searchParams, setSearchParams] = useSearchParams()
    const page = Math.max(1, Number(searchParams.get('page')) || 1)
    const [data, setData] = useState<PaginatedArticles | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const controller = new AbortController()
        setLoading(true)
        setError(null)
        fetchArticles(page).then(setData).catch((err: Error) => {
            if (err.name !== 'AbortError') setError(err.message)
        }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
        return () => controller.abort()
    }, [page])

    const featured = data?.results[0]
    const articles = page === 1 ? data?.results.slice(1) : data?.results
    const changePage = (nextPage: number) => {
        setSearchParams(nextPage === 1 ? {} : { page: String(nextPage) })
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    return <div className="articles-page">
        <Seo title="Restaurant Reviews and Food Guides | Recs Philippines" description="Read restaurant reviews, dining news, and practical food guides for Manila and across the Philippines." path={page === 1 ? "/articles" : `/articles?page=${page}`} />
        {loading && <ArticleSkeleton />}
        {!loading && error && <section className="article-status"><span>Could not load the table.</span><h2>{error}</h2><button onClick={() => window.location.reload()}>Try again</button></section>}
        {!loading && !error && featured && page === 1 && <section className="featured-article">
            <Link to={`/articles/${featured.slug}`} className="featured-art"><img src={featured.image} alt="" width="1040" height="700" fetchPriority="high" decoding="async" /><i>Food</i></Link>
            <div><p className="section-kicker">Latest story</p><h2><Link to={`/articles/${featured.slug}`}>{featured.title}</Link></h2><p>By {featured.author} / {formatDate(featured.created_at)}</p><Link to={`/articles/${featured.slug}`} className="text-link">Read the story <span>-&gt;</span></Link></div>
        </section>}
        {!loading && !error && <>
            <section className="articles-toolbar"><p>{data?.count ?? 0} stories</p><div><Link to="/articles/manage">Manage articles</Link><span>Page {page}</span></div></section>
            <section className="article-grid" id="all-articles">{articles?.map((article, index) => <article key={article.id}>
                <Link to={`/articles/${article.slug}`} className="article-art"><img src={article.image} alt="" loading="lazy" decoding="async" width="640" height="440" /><b>{String((page - 1) * 10 + index + (page === 1 ? 2 : 1)).padStart(2, '0')}</b></Link>
                <p>Food</p><h3><Link to={`/articles/${article.slug}`}>{article.title}</Link></h3><small>By {article.author} / {formatDate(article.created_at)}</small>
            </article>)}</section>
            <nav className="article-pagination" aria-label="Article pages"><button disabled={!data?.previous} onClick={() => changePage(page - 1)}>&lt;- Newer</button><span>{page} / {Math.ceil((data?.count ?? 0) / 10)}</span><button disabled={!data?.next} onClick={() => changePage(page + 1)}>Older -&gt;</button></nav>
        </>}
        <section className="article-cta"><p>Have a place everyone should know about?</p><h2>Put your friends on.</h2><Link to="/download" className="button button-dark">Download Recs <span>-&gt;</span></Link></section>
    </div>
}




