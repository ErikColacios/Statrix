import type { MetadataRoute } from 'next'
import { pool } from '@/util/postgres'

const BASE_URL = 'https://statrix.app'

// Generated on every request (Next caches nothing at build time, when the database isn't reachable)
export const dynamic = 'force-dynamic'

// A sitemap can have up to 50,000 URLs
const MAX_URLS_PER_TYPE = 15000

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const staticPages: MetadataRoute.Sitemap = [
        { url: `${BASE_URL}/`, changeFrequency: 'weekly', priority: 1 },
        { url: `${BASE_URL}/browseGames`, changeFrequency: 'daily', priority: 0.8 },
        { url: `${BASE_URL}/signup`, changeFrequency: 'monthly', priority: 0.5 },
        { url: `${BASE_URL}/privacy-policy`, changeFrequency: 'yearly', priority: 0.2 },
        { url: `${BASE_URL}/terms`, changeFrequency: 'yearly', priority: 0.2 },
    ]

    try {
        // Games that at least one user has in their library, the most tracked first
        const games = await pool.query(
            `SELECT game_id, COUNT(1)::int AS players FROM user_videogame GROUP BY game_id ORDER BY players DESC LIMIT $1`,
            [MAX_URLS_PER_TYPE]
        )

        // Only profiles with games, so Google doesn't index empty pages
        // lastModified is the last game activity of the user (status, score, hours...)
        const profiles = await pool.query(
            `SELECT usr.user_name, (SELECT MAX(act.action_date) FROM user_game_activity act WHERE act.user_id = usr.user_id) AS last_update
             FROM users usr
             WHERE usr.user_name IS NOT NULL
               AND EXISTS (SELECT 1 FROM user_videogame uv WHERE uv.user_id = usr.user_id)
             LIMIT $1`,
            [MAX_URLS_PER_TYPE]
        )

        const reviews = await pool.query(
            `SELECT review_id, review_date FROM reviews ORDER BY review_date DESC LIMIT $1`,
            [MAX_URLS_PER_TYPE]
        )

        return [
            ...staticPages,
            ...games.rows.map((row: any) => ({
                url: `${BASE_URL}/gamePage/${row.game_id}`,
                changeFrequency: 'weekly' as const,
                priority: 0.7,
            })),
            ...profiles.rows.map((row: any) => ({
                url: `${BASE_URL}/profile/${encodeURIComponent(row.user_name)}`,
                lastModified: row.last_update ? new Date(row.last_update) : undefined,
                changeFrequency: 'weekly' as const,
                priority: 0.6,
            })),
            ...reviews.rows.map((row: any) => ({
                url: `${BASE_URL}/review/${row.review_id}`,
                lastModified: row.review_date ? new Date(row.review_date) : undefined,
                changeFrequency: 'monthly' as const,
                priority: 0.5,
            })),
        ]
    } catch (error) {
        // If the database fails, at least the static pages are served
        console.error('Error generating the sitemap:', error)
        return staticPages
    }
}
