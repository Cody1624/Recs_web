import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'

export default function Header() {
    const [open, setOpen] = useState(false)
    const close = () => setOpen(false)

    return (
        <header className="site-header">
            <a href="/" className="logo" onClick={close} aria-label="Recs home">
                <span>r</span>recs
            </a>
            <button className="menu-button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Toggle navigation">
                <i />
                <i />
            </button>
            <nav className={open ? 'nav-open' : ''}>
                <a href="/">Home</a>
                <NavLink to="/articles" onClick={close}>Articles</NavLink>
                <Link to="/download" className="nav-download" onClick={close}>Download Recs <span>-&gt;</span></Link>
            </nav>
        </header>
    )
}

