export interface Restaurant {
    id: string
    name: string
    description?: string
    city?: string
    rating?: number
    image_url?: string
}

export interface BlogPost {
    id: number
    title: string
    slug: string
    author: string
    image: string
    created_at: string
}

export interface PaginatedArticles {
    count: number
    next: string | null
    previous: string | null
    results: BlogPost[]
}

export interface BlogPostDetail extends BlogPost {
    content: string
    restaurant?: { id: number; name: string } | null
    updated_at: string
    recent_posts: BlogPost[]
}
