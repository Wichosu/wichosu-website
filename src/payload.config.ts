import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { BlogEntry } from './collections/BlogEntry'
import { Category } from './collections/Category'
import { BookReview } from './collections/BookReview'
import { SITE_URL } from './lib/site'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const secret = process.env.PAYLOAD_SECRET
const databaseUrl = process.env.DATABASE_URL

if (!secret) {
  throw new Error('PAYLOAD_SECRET is not set')
}

if (!databaseUrl) {
  throw new Error('DATABASE_URL is not set')
}

/**
 * Payload only accepts cookie-authenticated requests whose `Origin` is listed in
 * `csrf`. A request from any other origin is treated as unauthenticated, so the
 * admin can still read public documents but every save fails with
 * "You are not allowed to perform this action."
 *
 * The admin is served on more than one origin: the apex domain, its `www`
 * alias, and — in development — whatever port `next dev` was started on. This
 * project uses 3100 because another app holds 3000. Any further origin (a
 * Coolify preview URL, for example) can be added through the comma-separated
 * `CSRF_ORIGINS` environment variable.
 */
const site = new URL(SITE_URL)
const siteOrigins = [site.origin]

if (!site.hostname.startsWith('www.')) {
  siteOrigins.push(`${site.protocol}//www.${site.host}`)
}

const configuredCsrfOrigins = (process.env.CSRF_ORIGINS ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

const devPorts = ['3000', '3100', process.env.PORT].filter((port): port is string => Boolean(port))

const devCsrfOrigins =
  process.env.NODE_ENV === 'production'
    ? []
    : devPorts.flatMap((port) => [`http://localhost:${port}`, `http://127.0.0.1:${port}`])

const csrf = [...new Set([...siteOrigins, ...configuredCsrfOrigins, ...devCsrfOrigins])]

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Media, BlogEntry, Category, BookReview],
  editor: lexicalEditor(),
  secret,
  serverURL: SITE_URL,
  csrf,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: databaseUrl,
    },
  }),
  sharp,
  plugins: [],
})
