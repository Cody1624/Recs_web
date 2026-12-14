import {pageFor,render,sitemap} from './seo.mjs'
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { brotliCompressSync, constants } from 'node:zlib'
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

const pending = new Map()
let xml, expires = 0, building
async function getApi(path, ttl = 300000) {
    if (pending.has(path)) return pending.get(path)
    const task = fetchApi(path, ttl).finally(()=>pending.delete(path))
    pending.set(path, task)
    return task
}

async function fetchApi(path, ttl = 300000) {
    const cached = apiCache.get(path)
    if (cached && cached.expires > Date.now()) return cached.value
    const response = await fetch(`${sourceUrl}${path}`, { signal: AbortSignal.timeout(15000), headers: { Accept: 'application/json' } })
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
            response.end(await readFile(join(publicDir,'robots.txt')))
            return
        }
        if (requestUrl.pathname === '/sitemap.xml') {
            if (!xml || Date.now() >= expires) {
                building ??= sitemap(getApi).then(value => {
                    xml = value
                    expires = Date.now()+3600000
                }).finally(()=>{building=undefined})
                try { await building } catch { console.error('Sitemap refresh unavailable') }
            }
            response.writeHead(xml?200:503, { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': xml?'public, max-age=3600':'no-store' })
            response.end(xml || await readFile(join(publicDir,'sitemap.xml')))
            return
        }
        if (requestUrl.pathname.startsWith('/content-api/')) {
            response.setHeader('X-Robots-Tag','noindex')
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
        let status=200
        if (isHtml) {
            if (requestUrl.pathname !== '/' && (requestUrl.pathname.endsWith('/') || requestUrl.pathname==='/index.html')) {
                response.writeHead(301,{Location:siteUrl+(requestUrl.pathname==='/index.html'?'/':requestUrl.pathname.replace(/\/+$/,''))+requestUrl.search})
                return response.end()
            }
            let page
            const initial = {}
            try {
                page=await pageFor(requestUrl,async (key,ttl)=>{
                    const data=await getApi(key,ttl)
                    if(key!=='/api/public/shortlist/') initial[key.slice(5)]=data
                    return data
                })
            }
            catch (err) {
                const missing=[400,404].includes(err.status)
                page={title:missing?'Page unavailable':'Recs is temporarily unavailable',status:missing?404:503,noindex:missing}
            }
            if(page.redirect) {
                response.writeHead(301,{Location:siteUrl+page.redirect})
                return response.end()
            }
            status=page.status||200
            if(status===503)response.setHeader('Retry-After','60')
            body=Buffer.from(render(body.toString(),page,initial))
            if(request.headers['accept-encoding']?.includes('br')) {
                body=brotliCompressSync(body,{params:{[constants.BROTLI_PARAM_QUALITY]:4}})
                response.setHeader('Content-Encoding','br')
            }
            response.setHeader('Vary','Accept-Encoding')
        }
        const headers = { 'Content-Type': types[extname(filePath)] || 'application/octet-stream', 'Cache-Control': isHtml ? 'no-cache' : 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' }
        if (!isHtml && br && request.headers['accept-encoding']?.includes('br')) { headers['Content-Encoding'] = 'br'; response.writeHead(200, headers); response.end(request.method === 'HEAD' ? undefined : br) }
        else { response.writeHead(status, headers); response.end(request.method === 'HEAD' ? undefined : body) }
    } catch (error) {
        console.error(error)
        response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
        response.end('Server error')
    }
}).listen(port, '0.0.0.0', () => console.log(`Recs listening on ${port}`))

