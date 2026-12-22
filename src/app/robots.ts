import type { MetadataRoute } from 'next'

// Public pages (landing, games, profiles, reviews) can be indexed. Private or session-only pages are kept out of Google.
export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: '*',
            allow: '/',
            disallow: [
                '/api/',
                '/admin',
                '/settings',
                '/chat',
                '/friends',
                '/match',
                '/mygames',
                '/mylists',
                '/newList',
                '/newUser',
                '/importSteamGames',
                '/list/',
                '/verifyEmail',
                '/passwordReset',
                '/forgotPassword',
                '/login',
            ],
        },
        sitemap: 'https://statrix.app/sitemap.xml',
    }
}
