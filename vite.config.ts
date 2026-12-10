import fs from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const RESPONSES_FILE = path.resolve(process.cwd(), 'data', 'responses.json')

function readResponsesFile(): unknown[] {
  try {
    if (!fs.existsSync(RESPONSES_FILE)) return []
    const parsed: unknown = JSON.parse(fs.readFileSync(RESPONSES_FILE, 'utf8'))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeResponsesFile(items: unknown[]): void {
  fs.mkdirSync(path.dirname(RESPONSES_FILE), { recursive: true })
  fs.writeFileSync(RESPONSES_FILE, JSON.stringify(items, null, 2), 'utf8')
}

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk: Buffer) => {
      raw += chunk.toString('utf8')
      if (raw.length > 65536) {
        reject(new Error('Payload too large'))
      }
    })
    req.on('end', () => {
      try {
        resolve(JSON.parse(raw || '{}') as Record<string, unknown>)
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
  })
}

function localResponsesApiPlugin(): Plugin {
  const middleware = async (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void,
  ) => {
    const urlPath = (req.url || '').split('?')[0]
    if (urlPath !== '/api/responses') {
      next()
      return
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')

    if (req.method === 'GET') {
      res.statusCode = 200
      res.end(JSON.stringify({ responses: readResponsesFile() }))
      return
    }

    if (req.method === 'POST') {
      try {
        const body = await readJsonBody(req)
        const existing = readResponsesFile()
        const saved = {
          ...body,
          delivery: {
            ...(typeof body.delivery === 'object' && body.delivery ? body.delivery : {}),
            serverSaved: true,
          },
        }
        writeResponsesFile([saved, ...existing].slice(0, 200))
        res.statusCode = 201
        res.end(JSON.stringify({ ok: true, response: saved }))
      } catch {
        res.statusCode = 400
        res.end(JSON.stringify({ ok: false, error: 'Invalid JSON payload' }))
      }
      return
    }

    if (req.method === 'DELETE') {
      writeResponsesFile([])
      res.statusCode = 200
      res.end(JSON.stringify({ ok: true }))
      return
    }

    res.statusCode = 405
    res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }))
  }

  return {
    name: 'local-responses-api',
    configureServer(server) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), localResponsesApiPlugin()],
  server: {
    host: true,
    allowedHosts: true,
  },
})
