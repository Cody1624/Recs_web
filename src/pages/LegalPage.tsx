import Seo from '@components/Seo'
type LegalPageProps = { type: 'privacy' | 'terms' }

const content = {
    privacy: {
        title: 'App Privacy Policy',
        intro: 'This Privacy Policy explains how Recs Philippines ("Recs", "we", "us") collects, uses, and protects information when you use our website and mobile application.',
        sections: [
            ['Information we collect', 'We may collect account details, profile information, restaurant recommendations, ratings, photos, saved places, contacts you choose to connect, approximate or precise location with permission, device information, and usage data.'],
            ['How we use information', 'We use this information to operate Recs, personalize recommendations, show activity from friends, improve safety and performance, communicate with you, and comply with legal obligations.'],
            ['Sharing', 'We do not sell personal information. We may share information with service providers that help us run Recs, when you direct us to share it, during a business transaction, or when required by law. Your public profile and recommendations may be visible to other users according to your settings.'],
            ['Your choices', 'You can update profile information, control app permissions, adjust visibility settings, and request access to or deletion of your account data by contacting privacy@recs.ph.'],
            ['Data security and retention', 'We use reasonable administrative, technical, and organizational safeguards. We retain information only as long as needed for the purposes described here or as required by law.'],
            ['Children', 'Recs is not directed to children under 13. We do not knowingly collect personal information from children under 13.'],
            ['Contact', 'Questions or requests can be sent to privacy@recs.ph.'],
        ],
    },
    terms: {
        title: 'Terms of Service',
        intro: 'These Terms govern your access to and use of the Recs website and mobile application. By using Recs, you agree to these Terms.',
        sections: [
            ['Using Recs', 'You must provide accurate account information, keep your login secure, and be legally able to enter this agreement. You are responsible for activity under your account.'],
            ['Your content', 'You retain ownership of the recommendations, ratings, photos, and other content you submit. You grant Recs a worldwide, non-exclusive license to host, display, reproduce, and distribute that content as needed to operate and improve the service.'],
            ['Community rules', 'Do not post unlawful, misleading, abusive, infringing, or harmful content; manipulate ratings; scrape the service; attempt unauthorized access; or use Recs to spam or harass others.'],
            ['Third-party places and links', 'Restaurant details, availability, pricing, and third-party links may change. Recs does not guarantee that user recommendations or third-party information are accurate or suitable for you.'],
            ['Service changes', 'We may modify, suspend, or discontinue parts of Recs. We may also suspend accounts that violate these Terms or create risk for users or the service.'],
            ['Disclaimers and liability', 'Recs is provided on an "as is" and "as available" basis. To the extent permitted by law, Recs disclaims implied warranties and is not liable for indirect, incidental, or consequential damages.'],
            ['Contact', 'Questions about these Terms can be sent to legal@recs.ph.'],
        ],
    },
}

export default function LegalPage({ type }: LegalPageProps) {
    const page = content[type]
    return (
        <div className="legal-page">
            <Seo title={`${page.title} | Recs`} description={`${page.title} for the Recs website and mobile application.`} path={type === "privacy" ? "/app-privacy-policy" : "/terms-of-service"} />
            <header><p className="section-kicker">Recs Philippines</p><h1>{page.title}</h1><span>Last updated: June 14, 2026</span></header>
            <div className="legal-content"><p className="legal-intro">{page.intro}</p>
                {page.sections.map(([heading, body], index) => <section key={heading}><b>{String(index + 1).padStart(2, '0')}</b><div><h2>{heading}</h2><p>{body}</p></div></section>)}
                <p className="legal-note">This starter policy should be reviewed by qualified Philippine counsel before launch, especially for compliance with the Data Privacy Act of 2012.</p>
            </div>
        </div>
    )
}

