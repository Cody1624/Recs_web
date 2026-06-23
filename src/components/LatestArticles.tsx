import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchArticles } from '@services/api'
import type { BlogPost } from '@models'

const formatDate = (value: string) => new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value))

export default function LatestArticles() {
    const [articles, setArticles] = useState<BlogPost[]>([])

    useEffect(() => {
        let active = true
        fetchArticles(1).then(data => { if (active) setArticles(data.results.slice(0, 3)) }).catch(() => undefined)
        return () => { active = false }
    }, [])

    return <section className="home-articles" aria-labelledby="latest-stories">
        <div className="home-articles-head"><div><p className="section-kicker">Fresh from the table</p><h2 id="latest-stories">Stories worth<br /><em>sharing.</em></h2></div><Link to="/articles">See all articles <span>-&gt;</span></Link></div>
        {articles.length ? <div className="home-article-grid">{articles.map(article => <article key={article.id}>
            <Link to={`/articles/${article.slug}`} className="home-article-image"><img src={article.image} alt="" loading="lazy" decoding="async" width="640" height="420" /></Link>
            <p>{formatDate(article.created_at)}</p><h3><Link to={`/articles/${article.slug}`}>{article.title}</Link></h3>
        </article>)}</div> : <div className="home-article-placeholder" aria-hidden="true"><i /><i /><i /></div>}
    </section>
}


