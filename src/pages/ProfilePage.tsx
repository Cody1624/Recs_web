import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Seo from '@components/Seo'
import { fetchPublicUserProfile } from '@services/api'
import type { PublicUserProfile } from '@models'

function ProfileShell({ profile }: { profile: PublicUserProfile | null }) {
    const username = profile?.username ?? 'your friend'
    const initial = (profile?.username?.[0] ?? 'r').toUpperCase()

    return <section className="social-preview profile-preview">
        <div className="preview-hero-copy">
            <h1>{profile ? `@${profile.username}` : 'Taste is better with receipts.'}</h1>
            {profile?.bio && <p className="preview-bio">{profile.bio}</p>}
            {!profile && <p className="preview-bio">Open a Recs profile to see a quick preview. The full friend graph, saved spots, private notes, and maps live in the app.</p>}
        </div>
        <div className="profile-card">
            <div className="profile-card-top">
                <div className="profile-avatar">{profile?.profile_picture ? <img src={profile.profile_picture} alt="" /> : <span>{initial}</span>}</div>
                <div><p>{profile?.tag_name ?? 'Local Guide'}</p><h2>@{username}</h2></div>
            </div>
            <div className="profile-stats"><span><b>{profile?.restaurant_review_count ?? '-'}</b>Reviews</span><span><b>{profile?.follower_count ?? '-'}</b>Followers</span><span><b>{profile?.cuisines_tried_count ?? '-'}</b>Cuisines</span></div>
            <div className="locked-panel"><h3>Want to check {profile ? `${username}'s` : 'their'} recs?</h3><p>Download the app to see saved restaurants, lists, friend activity, review history, and maps.</p><Link to="/download" className="button button-cream">Download Recs <span>-&gt;</span></Link></div>
        </div>
    </section>
}

export default function ProfilePage() {
    const { username } = useParams()
    const [profile, setProfile] = useState<PublicUserProfile | null>(null)
    const [loading, setLoading] = useState(Boolean(username))
    const [error, setError] = useState<string | null>(null)
    const [notFound, setNotFound] = useState(false)

    useEffect(() => {
        if (!username) {
            setLoading(false)
            return
        }
        let active = true
        setLoading(true)
        setError(null)
        setNotFound(false)
        fetchPublicUserProfile(username).then(result => {
            if (!active) return
            if (!result) setNotFound(true)
            setProfile(result)
        }).catch((err: Error) => {
            if (active) setError(err.message)
        }).finally(() => {
            if (active) setLoading(false)
        })
        return () => { active = false }
    }, [username])

    return <div className="preview-page">
        <Seo title={profile ? `@${profile.username} on Recs` : 'Recs Profile Preview'} description="Preview a Recs profile, then download the app to see trusted food recommendations, saved restaurants, and friend activity." path={username ? `/profile/${username}` : '/profile'} image={profile?.profile_picture} />
        {loading && <section className="preview-status"><span>Loading profile</span><h1>Pulling up the table.</h1></section>}
        {!loading && error && <section className="preview-status"><span>Preview unavailable</span><h1>{error}</h1><Link to="/download" className="button button-dark">Open in the app <span>-&gt;</span></Link></section>}
        {!loading && !error && notFound && <section className="preview-status"><span>Profile not found</span><h1>This profile may be private or unavailable.</h1><Link to="/download" className="button button-dark">Find friends on Recs <span>-&gt;</span></Link></section>}
        {!loading && !error && !notFound && <ProfileShell profile={profile} />}
    </div>
}
