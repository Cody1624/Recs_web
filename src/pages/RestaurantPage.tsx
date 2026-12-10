import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Seo from '@components/Seo'
import { fetchPublicRestaurantSummary } from '@services/api'
import type { PublicRestaurantReview, PublicRestaurantSummary } from '@models'

const choiceCopy: Record<PublicRestaurantReview['review_choice'], string> = {
    1: 'Recommend',
    2: 'Mid',
    3: 'Skip'
}

const formatDate = (value: string) => new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value))

function RestaurantShell({ restaurant }: { restaurant: PublicRestaurantSummary | null }) {
    const photos = restaurant?.photos ?? []
    const counts = restaurant?.review_choice_counts
    const total = counts ? Number(counts['1'] ?? 0) + Number(counts['2'] ?? 0) + Number(counts['3'] ?? 0) : 0

    return <section className="social-preview restaurant-preview">
        <div className="restaurant-gallery">
            <div className="gallery-main">{photos[0] ? <img src={photos[0]} alt="" /> : <span>Recs</span>}</div>
            <div>{[photos[1], photos[2]].map((photo, index) => <div className="gallery-tile" key={photo ?? index}>{photo ? <img src={photo} alt="" /> : <span>{index === 0 ? 'Food' : 'Friends'}</span>}</div>)}</div>
        </div>
        <div className="preview-hero-copy">
            <p className="section-kicker">Restaurant preview</p>
            <h1>{restaurant?.restaurant_name ?? 'Restaurant pages are better in the app.'}</h1>
            <p className="preview-bio">{restaurant ? `${restaurant.address}${restaurant.price ? ` / ${restaurant.price}` : ''}` : 'Get a public taste here. Full rankings, friend context, maps, photos, and saved notes are locked inside Recs.'}</p>
            {!!restaurant?.tags.length && <div className="tag-row">{restaurant.tags.slice(0, 4).map(tag => <span key={tag}>{tag}</span>)}</div>}
            <div className="restaurant-score"><span><b>{counts?.['1'] ?? '-'}</b>Recommend</span><span><b>{counts?.['2'] ?? '-'}</b>Mid</span><span><b>{counts?.['3'] ?? '-'}</b>Skip</span></div>
            {restaurant?.reviews?.length ? <div className="review-preview-list">{restaurant.reviews.map(review => <article key={`${review.username}-${review.review_date}`}>
                <p>{choiceCopy[review.review_choice]} / {formatDate(review.review_date)}</p>
                <h3>{review.notes}</h3>
                <span>@{review.username} / {review.tag_name}</span>
            </article>)}</div> : <div className="locked-panel"><span>{total ? `${total} public votes` : 'App only'}</span><h3>Want the full story before you book?</h3><p>Open Recs to see your friends' reviews, lists, private notes, dish photos, and nearby saves.</p></div>}
            <div className="preview-actions"><Link to="/download" className="button button-dark">Download Recs <span>-&gt;</span></Link><Link to="/articles" className="text-link">Read food guides <span>-&gt;</span></Link></div>
        </div>
    </section>
}

export default function RestaurantPage() {
    const { slug } = useParams()
    const [restaurant, setRestaurant] = useState<PublicRestaurantSummary | null>(null)
    const [loading, setLoading] = useState(Boolean(slug))
    const [error, setError] = useState<string | null>(null)
    const [notFound, setNotFound] = useState(false)

    useEffect(() => {
        if (!slug) {
            setLoading(false)
            return
        }
        let active = true
        setLoading(true)
        setError(null)
        setNotFound(false)
        fetchPublicRestaurantSummary(slug).then(result => {
            if (!active) return
            if (!result) setNotFound(true)
            setRestaurant(result)
        }).catch((err: Error) => {
            if (active) setError(err.message)
        }).finally(() => {
            if (active) setLoading(false)
        })
        return () => { active = false }
    }, [slug])

    return <div className="preview-page">
        <Seo title={restaurant ? `${restaurant.restaurant_name} on Recs` : 'Recs Restaurant Preview'} description="Preview a restaurant on Recs, then download the app to see friend reviews, photos, saved lists, and maps." path={slug ? `/restaurant/${slug}` : '/restaurant'} image={restaurant?.photos[0]} />
        {loading && <section className="preview-status"><span>Loading restaurant</span><h1>Checking the recs.</h1></section>}
        {!loading && error && <section className="preview-status"><span>Preview unavailable</span><h1>{error}</h1><Link to="/download" className="button button-dark">Open in the app <span>-&gt;</span></Link></section>}
        {!loading && !error && notFound && <section className="preview-status"><span>Restaurant not found</span><h1>This restaurant may be private or unavailable.</h1><Link to="/download" className="button button-dark">Explore on Recs <span>-&gt;</span></Link></section>}
        {!loading && !error && !notFound && <RestaurantShell restaurant={restaurant} />}
    </div>
}
