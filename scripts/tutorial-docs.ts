import { readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, extname, resolve } from 'node:path'
import { URL } from 'node:url'
import { unzipSync } from 'fflate'
import type { Plugin } from 'vite'

const mount = 'network-architecture-course'
const release = 'docs/network-architecture-course/releases/network-architecture-course-v2.1-windows.zip'
const contentTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.md': 'text/markdown; charset=utf-8',
}

export function tutorialDocs(): Plugin {
  let files: Map<string, Buffer>
  let output: string

  return {
    name: 'netops-tutorial-docs',
    configResolved(config) {
      const archive = unzipSync(readFileSync(resolve(config.root, release)), {
        filter: ({ name }) => /^(?:index\.html|(?:lessons|projects)\/\d+\.html|assets(?:\/[A-Za-z0-9_-]+)*\/[A-Za-z0-9_.-]+\.[A-Za-z0-9]+)$/.test(name),
      })
      files = new Map(Object.entries(archive).map(([name, bytes]) => {
        if (!name.endsWith('.html')) return [name, Buffer.from(bytes)]
        const home = name === 'index.html' ? '../' : '../../'
        const html = Buffer.from(bytes).toString('utf8')
        return [name, Buffer.from(html.replace('<!-- netops-home -->', `<a href="${home}">返回 NetOps</a>`))]
      }))
      if (!files.has('index.html') || !files.has('assets/site.js')) {
        throw new Error('The NetOps tutorial archive is missing its homepage or script.')
      }
      output = resolve(config.root, config.build.outDir, mount)
    },
    configureServer(server) {
      const base = server.config.base.startsWith('/') ? server.config.base : '/'
      const prefix = `${base}${mount}/`
      server.middlewares.use((request, response, next) => {
        const pathname = new URL(request.url ?? '/', 'http://localhost').pathname
        if (!pathname.startsWith(prefix)) return next()
        const name = pathname.slice(prefix.length) || 'index.html'
        if (request.method !== 'GET' && request.method !== 'HEAD') {
          response.statusCode = 405
          response.setHeader('Allow', 'GET, HEAD')
          return response.end()
        }
        const content = files.get(name)
        if (!content) {
          response.statusCode = 404
          return response.end('Not found')
        }
        response.setHeader('Content-Type', contentTypes[extname(name)] ?? 'application/octet-stream')
        response.setHeader('Content-Length', content.length)
        response.end(request.method === 'HEAD' ? undefined : content)
      })
    },
    async writeBundle() {
      await Promise.all([...files].map(async ([name, contents]) => {
        const destination = resolve(output, name)
        await mkdir(dirname(destination), { recursive: true })
        await writeFile(destination, contents)
      }))
    },
  }
}
