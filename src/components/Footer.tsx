import { Link } from 'react-router-dom'

export default function Footer() {
    return (
        <footer className="site-footer">
            <div className="footer-top">
                <Link to="/" className="logo logo-light"><span>r</span>recs</Link>
                <p>Good food is better<br />with good people.</p>
                <Link to="/download" className="footer-cta">Get the app <span>↗</span></Link>
            </div>
            <div className="footer-bottom">
                <span>© 2026 Recs Philippines</span>
                <div>
                    <Link to="/app-privacy-policy">App Privacy Policy</Link>
                    <Link to="/terms-of-service">Terms of Service</Link>
                    <a href="mailto:hello@recs.ph">hello@recs.ph</a>
                </div>
            </div>
        </footer>
    )
}
