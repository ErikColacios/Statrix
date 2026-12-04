// Finds the avatar and banner folders in Cloudflare R2 of users that no longer exist (deleted accounts)
// and, only with --delete, deletes them.
//
// Usage (from the root of the project, reads the .env file):
//   node scripts/cleanupOrphanR2Images.mjs            -> only lists the orphan folders, deletes nothing
//   node scripts/cleanupOrphanR2Images.mjs --delete   -> deletes the files of the orphan folders
//
// The database is only read (one SELECT of the user ids), nothing is changed in it.

import 'dotenv/config'
import pg from 'pg'
import { S3Client, ListObjectsV2Command, DeleteObjectsCommand } from '@aws-sdk/client-s3'

const FOLDERS = ['avatars/', 'banners/']
const shouldDelete = process.argv.includes('--delete')

const bucket = process.env.R2_BUCKET_NAME
if (!bucket) throw new Error('No R2 bucket name configured')

const s3 = new S3Client({
    region: 'auto',
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.eu.r2.cloudflarestorage.com`,
    forcePathStyle: true,
    credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY,
        secretAccessKey: process.env.R2_SECRET_KEY,
    },
    requestChecksumCalculation: 'WHEN_REQUIRED',
    maxAttempts: 2,
})

// Calls the R2 list command page by page (1000 results per page) and returns all the pages
async function listAll(params) {
    const pages = []
    let continuationToken
    do {
        const page = await s3.send(new ListObjectsV2Command({ Bucket: bucket, ...params, ContinuationToken: continuationToken }))
        pages.push(page)
        continuationToken = page.IsTruncated ? page.NextContinuationToken : undefined
    } while (continuationToken)
    return pages
}

// User ids that exist in the database
const pool = new pg.Pool({
    host: process.env.POSTGRES_HOST,
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DATABASE,
    port: process.env.POSTGRES_PORT,
})
const result = await pool.query('SELECT user_id FROM users')
await pool.end()
const existingUserIds = new Set(result.rows.map(row => String(row.user_id)))
console.log(`Users in the database: ${existingUserIds.size}`)

let totalFiles = 0
for (const folder of FOLDERS) {
    // Delimiter "/" returns the subfolders (one per user id) instead of every file
    const pages = await listAll({ Prefix: folder, Delimiter: '/' })
    const userFolders = pages.flatMap(page => (page.CommonPrefixes ?? []).map(p => p.Prefix))

    for (const userFolder of userFolders) {
        const userId = userFolder.slice(folder.length, -1)
        if (!userId || existingUserIds.has(userId)) continue

        const files = (await listAll({ Prefix: userFolder })).flatMap(page => page.Contents ?? [])
        totalFiles += files.length
        console.log(`Orphan: ${userFolder} (${files.length} files)`)

        if (shouldDelete && files.length > 0) {
            // DeleteObjects accepts 1000 files at most per call
            for (let i = 0; i < files.length; i += 1000) {
                await s3.send(new DeleteObjectsCommand({
                    Bucket: bucket,
                    Delete: { Objects: files.slice(i, i + 1000).map(file => ({ Key: file.Key })), Quiet: true },
                }))
            }
        }
    }
}

console.log(shouldDelete
    ? `Done: ${totalFiles} orphan files deleted`
    : `Done: ${totalFiles} orphan files found. Run it again with --delete to delete them`)
