import { Link } from 'react-router-dom'
import Icon from '@components/Icon'
import AppScreenshotPhone from '@components/AppScreenshotPhone'
import LatestArticles from '@components/LatestArticles'
import Seo from '@components/Seo'

type PhoneProps = {
    image: string | string[]
    alt: string
    loading?: 'eager' | 'lazy'
}

function Phone({ image, alt, loading = 'lazy' }: PhoneProps) {
    return <AppScreenshotPhone className="phone" image={image} alt={alt} loading={loading} />
}

export default function HomePage() {
    return <>
        <Seo title="Recs Philippines - Find food recommendations from friends" description="Discover restaurants, save trusted food recommendations, and find where to eat next with friends on Recs." />
        <section className="hero">
            <div className="hero-copy"><p className="eyebrow">Your next favorite place is already in the group chat.</p><h1>Find recs<br />from <em>friends.</em></h1><p className="hero-sub">Keep track of every place you love, swap honest food recs, and decide where to eat next.</p><Link to="/download" className="button button-dark">Download Recs <span>-&gt;</span></Link><div className="social-proof"><div className="mini-faces"><i>J</i><i>M</i><i>A</i></div><p><b>Join your food people</b><br />One trusted list, no endless scrolling.</p></div></div>
            <div className="hero-visual"><div className="food-collage"><div className="food-tile tile-one"><Icon name="noodles" /></div><div className="food-tile tile-two"><Icon name="dumpling" /></div><div className="food-tile tile-three"><Icon name="curry" /></div><div className="food-tile tile-four"><Icon name="dessert" /></div></div><Phone image={['/profile.jpg', '/restaurantsearch.jpg']} alt="Recs profile and restaurant search screenshots" loading="eager" /><div className="scribble">worth the trip!</div></div>
        </section>
        <section className="ticker" aria-label="Recs product benefits"><div>Save it <span>*</span> Share it <span>*</span> Eat better <span>*</span> Repeat <span>*</span></div></section>
        <LatestArticles />
        <section className="intro"><p className="section-kicker">Built for real recommendations</p><h2>Less algorithm.<br /><em>More appetite.</em></h2><p className="intro-copy">Recs turns the places your friends can't stop talking about into a useful, living map. Rate what you try, make lists for every mood, and keep the good stuff close.</p></section>
        <section className="features"><article><span className="feature-no">01</span><div className="feature-icon"><Icon name="friends" /></div><h3>Trust your circle</h3><p>See where friends actually ate, what they ordered, and whether they'd go back.</p></article><article><span className="feature-no">02</span><div className="feature-icon"><Icon name="pin" /></div><h3>Map every craving</h3><p>Find saved spots nearby, from a quick merienda to the dinner worth crossing town for.</p></article><article><span className="feature-no">03</span><div className="feature-icon"><Icon name="star" /></div><h3>Remember the order</h3><p>Keep private notes, ratings, photos, and the exact dish you'd recommend to a friend.</p></article></section>
        <section className="download-band"><div><p className="section-kicker">Free on iOS and Android</p><h2>Stop asking<br /><em>"Where should<br />we eat?"</em></h2><Link to="/download" className="button button-cream">Get Recs now <span>-&gt;</span></Link></div><div className="download-phone"><Phone image="/toprankings.jpg" alt="Recs top rankings screenshot" /></div></section>
    </>
}
