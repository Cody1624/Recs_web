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
    excerpt?: string
    content: string
    restaurant?: { id: number; name: string } | null
    is_html?: boolean
    updated_at: string
    recent_posts: BlogPost[]
}

export interface ArticleFormValues {
    title: string
    slug: string
    excerpt: string
    content: string
    restaurant: string
    is_html: boolean
    image?: File | null
}

export interface PublicUserProfile {
    username: string
    restaurant_review_count: number
    follower_count: number
    cuisines_tried_count: number
    profile_picture: string
    bio: string | null
    tag_name: string
}

export interface PublicRestaurantReview {
    username: string
    tag_name: string
    review_choice: 1 | 2 | 3
    notes: string
    review_date: string
}

export interface PublicRestaurantSummary {
    restaurant_name: string
    price: string | null
    address: string
    tags: string[]
    review_choice_counts: Record<'1' | '2' | '3', number>
    reviews: PublicRestaurantReview[]
    photos: string[]
}
