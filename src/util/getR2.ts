import { S3Client } from '@aws-sdk/client-s3'

// Only for server code (server actions): it uses the secret keys of Cloudflare R2
let client: S3Client | null = null

/**
 * Returns the S3 client connected to Cloudflare R2 and the name of the bucket.
 * The client is created only once and reused in the next calls.
 */
export default function getR2(): { s3: S3Client, bucket: string } {
    const bucket = process.env.R2_BUCKET_NAME
    if (!bucket) {
        throw new Error('No R2 bucket name configured')
    }

    if (!client) {
        client = new S3Client({
            region: 'auto',
            endpoint: `https://${process.env.R2_ACCOUNT_ID}.eu.r2.cloudflarestorage.com`,
            forcePathStyle: true,
            credentials: {
                accessKeyId: process.env.R2_ACCESS_KEY!,
                secretAccessKey: process.env.R2_SECRET_KEY!,
            },
            requestChecksumCalculation: 'WHEN_REQUIRED',
            maxAttempts: 2,
        })
    }

    return { s3: client, bucket }
}
