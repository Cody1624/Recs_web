import Skeleton from '../Skeleton'
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { createArticle, deleteArticle, fetchArticleDetail, fetchArticles, updateArticle, uploadInlineBlogImage } from '@services/api'
import type { ArticleFormValues, BlogPost, BlogPostDetail, PaginatedArticles } from '@models'
import Seo from '@components/Seo'

const emptyForm: ArticleFormValues = {
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    restaurant: '',
    is_html: true,
    image: null,
}

function cleanPreviewHtml(html: string) {
    const document = new DOMParser().parseFromString(html, 'text/html')
    document.querySelectorAll('script, style, iframe, object, embed, form').forEach(element => element.remove())
    document.querySelectorAll('*').forEach(element => {
        Array.from(element.attributes).forEach(attribute => {
            if (attribute.name.startsWith('on')) element.removeAttribute(attribute.name)
        })
    })
    return document.body.innerHTML
}

function formFromArticle(article: BlogPostDetail): ArticleFormValues {
    return {
        title: article.title,
        slug: article.slug,
        excerpt: article.excerpt ?? '',
        content: article.content,
        restaurant: article.restaurant?.id ? String(article.restaurant.id) : '',
        is_html: article.is_html ?? true,
        image: null,
    }
}

export default function ArticleAdminPage() {
    const [articles, setArticles] = useState<PaginatedArticles | null>(null)
    const [search, setSearch] = useState('')
    const [selectedSlug, setSelectedSlug] = useState<string | null>(null)
    const [originalSlug, setOriginalSlug] = useState<string | null>(null)
    const [form, setForm] = useState<ArticleFormValues>(emptyForm)
    const [loadingList, setLoadingList] = useState(true)
    const [loadingArticle, setLoadingArticle] = useState(false)
    const [saving, setSaving] = useState(false)
    const [deleting, setDeleting] = useState(false)
    const [message, setMessage] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)
    const inlineImageInput = useRef<HTMLInputElement>(null)
    const previewHtml = useMemo(() => cleanPreviewHtml(form.content), [form.content])

    useEffect(() => {
        let ignore = false
        setLoadingList(true)
        fetchArticles(1, search).then(data => { if (!ignore) setArticles(data) }).catch((err: Error) => {
            if (!ignore) setError(err.message)
        }).finally(() => { if (!ignore) setLoadingList(false) })
        return () => { ignore = true }
    }, [search])

    const updateField = <Key extends keyof ArticleFormValues>(key: Key, value: ArticleFormValues[Key]) => {
        setForm(current => ({ ...current, [key]: value }))
    }

    const loadArticle = async (article: BlogPost) => {
        setError(null)
        setMessage(null)
        setLoadingArticle(true)
        try {
            const detail = await fetchArticleDetail(article.slug)
            setSelectedSlug(detail.slug)
            setOriginalSlug(detail.slug)
            setForm(formFromArticle(detail))
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unable to load article.')
        } finally {
            setLoadingArticle(false)
        }
    }

    const newArticle = () => {
        setSelectedSlug(null)
        setOriginalSlug(null)
        setForm(emptyForm)
        setMessage(null)
        setError(null)
    }

    const refreshList = async (nextSearch = search) => {
        setArticles(await fetchArticles(1, nextSearch))
    }

    const saveArticle = async (event: FormEvent) => {
        event.preventDefault()
        setSaving(true)
        setError(null)
        setMessage(null)
        try {
            const saved = originalSlug ? await updateArticle(originalSlug, form) : await createArticle(form)
            setSelectedSlug(saved.slug)
            setOriginalSlug(saved.slug)
            setForm(formFromArticle(saved))
            await refreshList()
            setMessage(originalSlug ? 'Article updated.' : 'Article created.')
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unable to save article.')
        } finally {
            setSaving(false)
        }
    }

    const removeArticle = async () => {
        if (!originalSlug || !window.confirm(`Permanently delete "${form.title || originalSlug}"?`)) return
        setDeleting(true)
        setError(null)
        setMessage(null)
        try {
            await deleteArticle(originalSlug)
            newArticle()
            await refreshList()
            setMessage('Article deleted.')
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unable to delete article.')
        } finally {
            setDeleting(false)
        }
    }

    const insertInlineImage = async (file: File | undefined) => {
        if (!file) return
        setError(null)
        try {
            const { url } = await uploadInlineBlogImage(file)
            updateField('content', `${form.content}\n<p><img src="${url}" alt="" /></p>`)
            setMessage('Inline image inserted.')
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unable to upload inline image.')
        } finally {
            if (inlineImageInput.current) inlineImageInput.current.value = ''
        }
    }

    return <div className="article-admin-page">
        <Seo title="Article Manager | Recs" description="Create, edit, preview, and delete Recs articles." path="/articles/manage" />
        <header className="article-admin-header">
            <div><p className="section-kicker">Staff editor</p><h1>Articles</h1></div>
            <Link to="/articles" className="text-link">View public page <span>-&gt;</span></Link>
        </header>
        <section className="article-admin-shell">
            <aside className="article-admin-list">
                <div className="admin-list-head"><h2>Stories</h2><button type="button" onClick={newArticle}>New</button></div>
                <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search articles" aria-label="Search articles" />
                {loadingList && <Skeleton/>}
                {!loadingList && articles?.results.map(article => <button type="button" key={article.id} className={article.slug === selectedSlug ? 'active' : ''} onClick={() => loadArticle(article)}>
                    <span>{article.title}</span><small>{article.slug}</small>
                </button>)}
            </aside>
            <form className="article-admin-form" onSubmit={saveArticle}>
                <div className="admin-form-status">
                    <span>{originalSlug ? 'Editing article' : 'New article'}</span>
                    {message && <b>{message}</b>}
                    {error && <strong>{error}</strong>}
                </div>
                {loadingArticle && <Skeleton/>}<fieldset disabled={saving || deleting || loadingArticle}>
                    <label>Title<input required maxLength={255} value={form.title} onChange={event => updateField('title', event.target.value)} /></label>
                    <div className="admin-form-row">
                        <label>Slug<input value={form.slug} onChange={event => updateField('slug', event.target.value)} placeholder="Leave blank to auto-generate" /></label>
                        <label>Restaurant ID<input inputMode="numeric" value={form.restaurant} onChange={event => updateField('restaurant', event.target.value.replace(/\D/g, ''))} placeholder="Optional" /></label>
                    </div>
                    <label>Excerpt<textarea maxLength={300} rows={3} value={form.excerpt} onChange={event => updateField('excerpt', event.target.value)} /></label>
                    <label>Main image<input type="file" accept="image/*" onChange={event => updateField('image', event.target.files?.[0] ?? null)} /></label>
                    <div className="admin-editor-tools">
                        <label><input type="checkbox" checked={form.is_html} onChange={event => updateField('is_html', event.target.checked)} /> HTML content</label>
                        <input ref={inlineImageInput} type="file" accept="image/*" hidden onChange={event => insertInlineImage(event.target.files?.[0])} />
                        <button type="button" onClick={() => inlineImageInput.current?.click()}>Insert image</button>
                    </div>
                    <label>Content<textarea required rows={18} value={form.content} onChange={event => updateField('content', event.target.value)} placeholder="<p>Opening paragraph...</p>" /></label>
                    <div className="admin-actions">
                        <button type="submit" className="button button-dark" disabled={saving}>{saving ? 'Saving...' : 'Save article'}</button>
                        {originalSlug && <Link to={`/articles/${selectedSlug ?? originalSlug}`} className="text-link">Open story <span>-&gt;</span></Link>}
                        {originalSlug && <button type="button" className="admin-delete" onClick={removeArticle} disabled={deleting}>{deleting ? 'Deleting...' : 'Delete'}</button>}
                    </div>
                </fieldset>
            </form>
            <aside className="article-admin-preview">
                <p className="section-kicker">Preview</p>
                <h2>{form.title || 'Untitled article'}</h2>
                {form.excerpt && <p>{form.excerpt}</p>}
                <div className="article-body" dangerouslySetInnerHTML={{ __html: previewHtml }} />
            </aside>
        </section>
    </div>
}
