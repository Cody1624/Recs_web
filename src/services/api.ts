import type { BlogPostDetail, PaginatedArticles } from '../types'

const API_BASE_URL = '/content-api'
const cache = new Map<string, Promise<unknown>>()

async function request<T>(endpoint: string): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, { headers: { Accept: 'application/json' } })
    if (!response.ok) throw new Error(response.status === 404 ? 'Article not found.' : `Unable to load content (${response.status}).`)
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

export function fetchArticles(page = 1): Promise<PaginatedArticles> {
    return fetchFromAPI<PaginatedArticles>(`/articles/?page=${page}`)
}

export function fetchArticleDetail(slug: string): Promise<BlogPostDetail> {
    return fetchFromAPI<BlogPostDetail>(`/articles/${encodeURIComponent(slug)}/`)
}
