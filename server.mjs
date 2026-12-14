import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { brotliCompressSync } from 'node:zlib'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(fileURLToPath(new URL('.', import.meta.url)), 'dist')
const publicDir = join(fileURLToPath(new URL('.', import.meta.url)), 'public')
const port = Number(process.env.PORT || 3000)
const siteUrl = 'https://recs.ph'
const sourceUrl = 'https://remyeats.com'
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.woff2': 'font/woff2', '.webp': 'image/webp', '.ico': 'image/x-icon' }
const apiCache = new Map()
const fileCache = new Map()

const escapeHtml = value => String(value || '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character])
const plainText = value => String(value || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

async function getApi(path, ttl = 300000) {
    const cached = apiCache.get(path)
    if (cached && cached.expires > Date.now()) return cached.value
    const response = await fetch(`${sourceUrl}${path}`, { headers: { Accept: 'application/json' } })
    if (!response.ok) throw Object.assign(new Error(`Upstream ${response.status}`), { status: response.status })
    const value = await response.json()
    if (apiCache.size >= 500) apiCache.delete(apiCache.keys().next().value)
    if (ttl) apiCache.set(path, { value, expires: Date.now() + ttl })
    return value
}

async function proxyApiRequest(clientRequest, clientResponse, apiPath) {
    const headers = {}
    for (const name of ['accept', 'authorization', 'content-type', 'cookie', 'x-csrftoken']) {
        if (clientRequest.headers[name]) headers[name] = clientRequest.headers[name]
    }
    const upstream = await fetch(`${sourceUrl}${apiPath}`, {
        method: clientRequest.method,
        headers,
        body: ['GET', 'HEAD'].includes(clientRequest.method || 'GET') ? undefined : clientRequest,
        duplex: 'half',
    })
    const responseHeaders = { 'Cache-Control': 'no-store' }
    const contentType = upstream.headers.get('content-type')
    if (contentType) responseHeaders['Content-Type'] = contentType
    clientResponse.writeHead(upstream.status, responseHeaders)
    if (clientRequest.method === 'HEAD' || upstream.status === 204) {
        clientResponse.end()
        return
    }
    clientResponse.end(Buffer.from(await upstream.arrayBuffer()))
}

function injectArticleSeo(html, article) {
    const title = `${article.title} | Recs`
    const description = plainText(article.content).slice(0, 155)
    const canonical = `${siteUrl}/articles/${article.slug}`
    const schema = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: article.title, image: [article.image], datePublished: article.created_at, dateModified: article.updated_at, author: { '@type': 'Person', name: article.author }, publisher: { '@type': 'Organization', name: 'Recs', url: siteUrl }, mainEntityOfPage: canonical })
    return html
        .replace(/<title>.*?<\/title>/s, `<title>${escapeHtml(title)}</title>`)
        .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${escapeHtml(description)}" />`)
        .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${escapeHtml(title)}" />`)
        .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${escapeHtml(description)}" />`)
        .replace(/<meta property="og:type"[^>]*>/, '<meta property="og:type" content="article" />')
        .replace(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${canonical}" />`)
        .replace(/<meta property="og:image"[^>]*>/, `<meta property="og:image" content="${escapeHtml(article.image)}" />`)
        .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${canonical}" />`)
        .replace('</head>', `<meta property="article:published_time" content="${escapeHtml(article.created_at)}" /><script type="application/ld+json">${schema.replaceAll('<', '\\u003c')}</script></head>`)
}

async function sitemap() {
    const urls = [`${siteUrl}/`, `${siteUrl}/articles`, `${siteUrl}/download`, `${siteUrl}/app-privacy-policy`, `${siteUrl}/terms-of-service`]
    urls.push(`${siteUrl}/guides`)
    try {
        const guides = await getApi('/api/public/guides/', 0)
        guides.results.forEach(g => urls.push(`${siteUrl}/guides/${g.slug}`))
    } catch { /* Discovery remains available during rollout. */ }
    let page = 1
    while (page <= 20) {
        const data = await getApi(`/api/articles/?page=${page}`, 3600000)
        data.results.forEach(article => urls.push(`${siteUrl}/articles/${article.slug}`))
        if (!data.next) break
        page += 1
    }
    return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(url => `<url><loc>${escapeHtml(url)}</loc></url>`).join('')}</urlset>`
}

async function staticFile(filePath) {
    const cached = fileCache.get(filePath)
    if (cached) return cached
    const body = await readFile(filePath)
    const value = { body, br: body.length > 1024 ? brotliCompressSync(body) : null }
    fileCache.set(filePath, value)
    return value
}

createServer(async (request, response) => {
    try {
        const requestUrl = new URL(request.url || '/', 'http://localhost')
        if (requestUrl.pathname === '/robots.txt') {
            response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400' })
            response.end(`User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`)
            return
        }
        if (requestUrl.pathname === '/sitemap.xml') {
            response.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' })
            try {
                response.end(await sitemap())
            } catch {
                response.end(await readFile(join(publicDir, 'sitemap.xml'), 'utf8'))
            }
            return
        }
        if (requestUrl.pathname.startsWith('/content-api/')) {
            const apiPath = requestUrl.pathname.replace(/^\/content-api/, '/api') + requestUrl.search
            if (request.method !== 'GET' && request.method !== 'HEAD') {
                try {
                    await proxyApiRequest(request, response, apiPath)
                } catch (error) {
                    console.error('Article API mutation unavailable:', error)
                    response.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
                    response.end(JSON.stringify({ detail: 'Article action is temporarily unavailable.' }))
                }
                return
            }
            try {
                const editorial = /^\/api\/public\/(guides|reading)\//.test(apiPath)
                const body = JSON.stringify(await getApi(apiPath, editorial ? 0 : 300000))
                response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': editorial ? 'no-store' : 'public, max-age=300, stale-while-revalidate=600' })
                response.end(body)
            } catch (error) {
                if ([400, 404, 429].includes(error.status)) {
                    response.writeHead(error.status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
                    response.end(JSON.stringify({detail:'Content unavailable'}))
                    return
                }
                console.error('Content API unavailable:', error)
                response.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
                response.end(JSON.stringify({ detail: 'Articles are temporarily unavailable.' }))
            }
            return
        }

        const pathname = decodeURIComponent(requestUrl.pathname)
        let filePath = normalize(join(root, pathname === '/' ? 'index.html' : pathname))
        if (!filePath.startsWith(root)) throw new Error('Invalid path')

        // Try public directory first for static assets
        const publicFilePath = normalize(join(publicDir, pathname))
        if (pathname !== '/' && publicFilePath.startsWith(publicDir)) {
            try {
                const publicFile = await stat(publicFilePath)
                if (publicFile.isFile()) filePath = publicFilePath
            } catch {
                // File not in public, continue with dist
            }
        }

        try { if ((await stat(filePath)).isDirectory()) filePath = join(filePath, 'index.html') } catch { filePath = join(root, 'index.html') }
        let { body, br } = await staticFile(filePath)
        const isHtml = extname(filePath) === '.html'
        if (isHtml && /^\/(guides|articles|restaurant|download|$)/.test(pathname)) {
            const label = pathname === "/download" ? "Download Recs" : pathname === '/articles' ? 'Food stories from Remy Eats' :
                pathname === '/guides' ? 'Metro Manila dining guides' :
                pathname.split('/')[2]?.replaceAll('-', ' ') ||
                ['brand','mall','area','city','cuisine','budget'].map(key => requestUrl.searchParams.get(key)).find(Boolean)
            const title = escapeHtml(label ? `${label} | Recs` : 'Where to eat in Metro Manila | Recs')
            const canonical = escapeHtml(siteUrl + requestUrl.pathname + requestUrl.search)
            body = Buffer.from(body.toString()
                .replace(/<title>.*?<\/title>/s, () => `<title>${title}</title>`)
                .replace(/<meta property="og:title"[^>]*>/, () => `<meta property="og:title" content="${title}" />`)
                .replace(/<meta property="og:url"[^>]*>/, () => `<meta property="og:url" content="${canonical}" />`)
                .replace(/<link rel="canonical"[^>]*>/, () => `<link rel="canonical" href="${canonical}" />`))
        }
        const articleMatch = pathname.match(/^\/articles\/([^/]+)\/?$/)
        if (isHtml && articleMatch) {
            try { body = Buffer.from(injectArticleSeo(body.toString(), await getApi(`/api/articles/${encodeURIComponent(articleMatch[1])}/`))) } catch { /* Client renders the error state. */ }
            br = null
        }
        const headers = { 'Content-Type': types[extname(filePath)] || 'application/octet-stream', 'Cache-Control': isHtml ? 'no-cache' : 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' }
        if (!isHtml && br && request.headers['accept-encoding']?.includes('br')) { headers['Content-Encoding'] = 'br'; response.writeHead(200, headers); response.end(request.method === 'HEAD' ? undefined : br) }
        else { response.writeHead(200, headers); response.end(request.method === 'HEAD' ? undefined : body) }
    } catch (error) {
        console.error(error)
        response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
        response.end('Server error')
    }
}).listen(port, '0.0.0.0', () => console.log(`Recs listening on ${port}`))

