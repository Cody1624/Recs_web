import { Link } from 'react-router-dom'
import AppScreenshotPhone from '@components/AppScreenshotPhone'
import Seo from '@components/Seo'

export default function DownloadPage() {
    return <div className="download-page">
        <Seo title="Download Recs - Food recommendations from friends" description="Download Recs to save restaurants, share food recommendations, and decide where to eat with friends." path="/download" />
        <section className="download-hero">
            <div><p className="eyebrow">Available now across the Philippines</p><h1>Your friends<br />have <em>taste.</em></h1><p>Bring every trusted food recommendation into one place. Recs is free to download and better with friends.</p>
                <div className="store-buttons"><a href="https://apps.apple.com/ph/app/recs-remy-eats/id6648794626" target="_blank" rel="noreferrer"><img src="/apple-app-store.png" alt="" width="24" height="24" /><div><small>Download on the</small><b>App Store</b></div></a><a href="https://play.google.com/store/apps/details?id=com.remyeats.remyapp&amp;hl=en" target="_blank" rel="noreferrer"><img src="/google-play-store.png" alt="" width="24" height="24" /><div><small>Get it on</small><b>Google Play</b></div></a></div>
            </div>
            <div className="download-stack"><AppScreenshotPhone className="mini-screen screen-back" image="/profile.jpg" alt="Recs profile screenshot" /><AppScreenshotPhone className="mini-screen screen-front" image="/restaurantsearch.jpg" alt="Recs restaurant search screenshot" /></div>
        </section>
        <section className="download-steps"><p className="section-kicker">How it works</p><h2>Three taps from<br /><em>a better meal.</em></h2><div><article><b>1</b><h3>Follow friends</h3><p>Build your circle with people whose taste you trust.</p></article><article><b>2</b><h3>Save recs</h3><p>Add places, dishes, notes, and ratings while they are fresh.</p></article><article><b>3</b><h3>Go eat</h3><p>Open your map whenever the group needs a plan.</p></article></div></section>
        <section className="waitlist"><p>Get launch news and city drops.</p><form onSubmit={(event) => event.preventDefault()}><label className="sr-only" htmlFor="email">Email address</label><input id="email" type="email" placeholder="you@email.com" required /><button type="submit">Join the list -&gt;</button></form><small>By joining, you agree to our <Link to="/app-privacy-policy">Privacy Policy</Link>.</small></section>
    </div>
}
