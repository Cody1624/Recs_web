import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchArticleDetail } from '@services/api'
import type { BlogPostDetail } from '@models'
import Seo from '@components/Seo'

const formatDate = (value: string) => new Intl.DateTimeFormat('en-PH', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(value))

function cleanArticleHtml(html: string) {
    const document = new DOMParser().parseFromString(html, 'text/html')
    document.querySelectorAll('script, style, iframe, object, embed, form').forEach(element => element.remove())
    document.querySelectorAll('*').forEach(element => {
        Array.from(element.attributes).forEach(attribute => {
            if (attribute.name.startsWith('on') || attribute.name === 'style') element.removeAttribute(attribute.name)
        })
        if (element instanceof HTMLAnchorElement) { element.target = '_blank'; element.rel = 'noopener noreferrer' }
        if (element instanceof HTMLImageElement) { element.loading = 'lazy'; element.decoding = 'async'; element.alt ||= '' }
    })
    return document.body.innerHTML
}

export default function ArticleDetailPage() {
    const { slug = '' } = useParams()
    const [article, setArticle] = useState<BlogPostDetail | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const controller = new AbortController()
        setLoading(true); setError(null); setArticle(null); window.scrollTo(0, 0)
        fetchArticleDetail(slug).then(setArticle).catch((err: Error) => {
            if (err.name !== 'AbortError') setError(err.message)
        }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
        return () => controller.abort()
    }, [slug])

    const content = useMemo(() => cleanArticleHtml(article?.content ?? ''), [article?.content])
    if (loading) return <div className="article-reader-loading"><i /><span /><span /><span /></div>
    if (error || !article) return <section className="article-status article-detail-error"><span>404 / Empty plate</span><h1>{error || 'Article not found.'}</h1><Link to="/articles">Back to all articles</Link></section>
    const wordCount = article.content.replace(/<[^>]+>/g, '').trim().split(/\s+/).length

    return <article className="article-detail-page">
        <Seo title={`${article.title} | Recs`} description={article.content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 155)} path={`/articles/${article.slug}`} image={article.image} type="article" publishedAt={article.created_at} />
        <header className="article-detail-header"><Link to="/articles" className="article-back">&lt;- All articles</Link><p className="section-kicker">{article.restaurant?.name || 'The Recs edit'}</p><h1>{article.title}</h1><div className="article-byline"><span>By <b>{article.author}</b></span><span>{formatDate(article.created_at)}</span><span>{Math.max(3, Math.ceil(wordCount / 220))} min read</span></div></header>
        <figure className="article-lead"><img src={article.image} alt={article.title} width="1280" height="720" fetchPriority="high" decoding="async" /></figure>
        <div className="article-reader-layout"><aside><span>Share this story</span><a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`} target="_blank" rel="noreferrer">Facebook</a><button onClick={() => navigator.clipboard?.writeText(window.location.href)}>Copy link</button></aside><div className="article-body" dangerouslySetInnerHTML={{ __html: content }} /></div>
        {article.recent_posts?.length > 0 && <section className="related-articles"><div className="related-heading"><p className="section-kicker">Keep reading</p><h2>More food stories<br /><em>from Recs.</em></h2></div><div className="related-grid">{article.recent_posts.slice(0, 3).map(post => <article key={post.id}><Link to={`/articles/${post.slug}`}><img src={post.image} alt="" loading="lazy" decoding="async" width="640" height="440" /></Link><p>{formatDate(post.created_at)}</p><h3><Link to={`/articles/${post.slug}`}>{post.title}</Link></h3></article>)}</div></section>}
    </article>
}




