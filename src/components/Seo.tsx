import { useEffect } from 'react'

interface SeoProps {
    title: string
    description: string
    path?: string
    image?: string
    type?: 'website' | 'article'
    publishedAt?: string
}

const SITE_URL = 'https://recs.ph'

function setMeta(selector: string, attributes: Record<string, string>) {
    let element = document.head.querySelector<HTMLMetaElement>(selector)
    if (!element) {
        element = document.createElement('meta')
        document.head.appendChild(element)
    }
    Object.entries(attributes).forEach(([key, value]) => element?.setAttribute(key, value))
}

export default function Seo({ title, description, path = '/', image = `${SITE_URL}/social-card.jpg`, type = 'website', publishedAt }: SeoProps) {
    useEffect(() => {
        const url = `${SITE_URL}${path}`
        document.title = title
        setMeta('meta[name="description"]', { name: 'description', content: description })
        setMeta('meta[property="og:title"]', { property: 'og:title', content: title })
        setMeta('meta[property="og:description"]', { property: 'og:description', content: description })
        setMeta('meta[property="og:type"]', { property: 'og:type', content: type })
        setMeta('meta[property="og:url"]', { property: 'og:url', content: url })
        setMeta('meta[property="og:image"]', { property: 'og:image', content: image })
        setMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' })
        setMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title })
        setMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description })
        setMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: image })
        if (publishedAt) setMeta('meta[property="article:published_time"]', { property: 'article:published_time', content: publishedAt })
        let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
        if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical) }
        canonical.href = url
    }, [description, image, path, publishedAt, title, type])
    return null
}


