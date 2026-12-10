import type { BlogPostDetail, PaginatedArticles } from '../types'

import type { ArticleFormValues } from '../types'

const API_BASE_URL = '/content-api'
const cache = new Map<string, Promise<unknown>>()

function csrfToken() {
    return document.cookie.split('; ').find(cookie => cookie.startsWith('csrftoken='))?.split('=')[1]
}

function authHeader() {
    const value = window.localStorage.getItem('recsApiAuthorization') || window.localStorage.getItem('recsApiToken')
    if (!value) return null
    return /^(Bearer|Basic|Token)\s/i.test(value) ? value : `Token ${value}`
}

async function responseError(response: Response) {
    try {
        const body = await response.json()
        const detail = body.detail || Object.entries(body).map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : String(value)}`).join(' ')
        return detail || `Request failed (${response.status}).`
    } catch {
        return response.status === 404 ? 'Article not found.' : `Request failed (${response.status}).`
    }
}

async function request<T>(endpoint: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers)
    headers.set('Accept', 'application/json')
    const token = csrfToken()
    if (token && !headers.has('X-CSRFToken')) headers.set('X-CSRFToken', decodeURIComponent(token))
    const authorization = authHeader()
    if (authorization && !headers.has('Authorization')) headers.set('Authorization', authorization)
    const response = await fetch(`${API_BASE_URL}${endpoint}`, { credentials: 'include', ...init, headers })
    if (!response.ok) throw new Error(await responseError(response))
    if (response.status === 204) return undefined as T
    return response.json() as Promise<T>
}

export function fetchFromAPI<T>(endpoint: string): Promise<T> {
    if (!cache.has(endpoint)) {
        cache.set(endpoint, request<T>(endpoint).catch(error => {
            cache.delete(endpoint)
            throw error
        }))
    }
    return cache.get(endpoint) as Promise<T>
}

export function clearArticleCache() {
    Array.from(cache.keys()).forEach(key => {
        if (key.startsWith('/articles/')) cache.delete(key)
    })
}

export function fetchArticles(page = 1, search = ''): Promise<PaginatedArticles> {
    const params = new URLSearchParams({ page: String(page) })
    if (search.trim()) params.set('search', search.trim())
    return fetchFromAPI<PaginatedArticles>(`/articles/?${params}`)
}

export function fetchArticleDetail(slug: string): Promise<BlogPostDetail> {
    return fetchFromAPI<BlogPostDetail>(`/articles/${encodeURIComponent(slug)}/`)
}

async function publicRequest<T>(endpoint: string): Promise<T | null> {
    const response = await fetch(endpoint, { credentials: 'include', headers: { Accept: 'application/json' } })
    if (response.status === 404) return null
    if (response.status === 429) throw new Error('Too many people are opening this preview. Try again in a little while.')
    if (!response.ok) throw new Error(`Could not load this preview (${response.status}).`)
    return response.json() as Promise<T>
}

export function fetchPublicUserProfile(username: string): Promise<import('../types').PublicUserProfile | null> {
    return publicRequest<import('../types').PublicUserProfile>(`${API_BASE_URL}/public/users/${encodeURIComponent(username)}/`)
}

export function fetchPublicRestaurantSummary(slug: string): Promise<import('../types').PublicRestaurantSummary | null> {
    return publicRequest<import('../types').PublicRestaurantSummary>(`${API_BASE_URL}/public/restaurants/${encodeURIComponent(slug)}/`)
}

function articleFormData(values: ArticleFormValues) {
    const form = new FormData()
    form.set('title', values.title)
    form.set('slug', values.slug)
    form.set('excerpt', values.excerpt)
    form.set('content', values.content)
    form.set('is_html', String(values.is_html))
    if (values.restaurant.trim()) form.set('restaurant', values.restaurant.trim())
    if (values.image) form.set('image', values.image)
    return form
}

export async function createArticle(values: ArticleFormValues): Promise<BlogPostDetail> {
    const article = await request<BlogPostDetail>('/articles/', { method: 'POST', body: articleFormData(values) })
    clearArticleCache()
    return article
}

export async function updateArticle(slug: string, values: ArticleFormValues): Promise<BlogPostDetail> {
    const article = await request<BlogPostDetail>(`/articles/${encodeURIComponent(slug)}/`, { method: 'PATCH', body: articleFormData(values) })
    clearArticleCache()
    return article
}

export async function deleteArticle(slug: string): Promise<void> {
    await request<void>(`/articles/${encodeURIComponent(slug)}/`, { method: 'DELETE' })
    clearArticleCache()
}

export async function uploadInlineBlogImage(image: File): Promise<{ url: string }> {
    const form = new FormData()
    form.set('image', image)
    return request<{ url: string }>('/blog/upload-image/', { method: 'POST', body: form })
}
