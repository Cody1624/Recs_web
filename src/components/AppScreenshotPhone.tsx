type AppScreenshotPhoneProps = {
    className?: string
    image: string | string[]
    alt?: string
    loading?: 'eager' | 'lazy'
}

export default function AppScreenshotPhone({ className = '', image, alt = 'Recs app screenshot', loading = 'lazy' }: AppScreenshotPhoneProps) {
    const images = Array.isArray(image) ? image : [image]

    return <div className={`app-screenshot-phone ${className}`.trim()} aria-label={alt}>
        {images.map((src, index) => <img key={src} src={src} alt={index === 0 ? alt : ''} loading={index === 0 ? loading : 'lazy'} decoding="async" />)}
    </div>
}
