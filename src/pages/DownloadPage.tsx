import { useEffect } from 'react'
import Skeleton from '../Skeleton'

// Enter the same Recs shell when navigating from a legacy React Router page.
export default function DownloadPage() {
    useEffect(() => { window.location.replace('/download') }, [])
    return <Skeleton />
}
