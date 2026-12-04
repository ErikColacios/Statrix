import { DeleteObjectsCommand, ListObjectsV2Command } from '@aws-sdk/client-s3'
import getR2 from './getR2'

/**
 * Deletes all the files of a "folder" in Cloudflare R2, for example "avatars/{userId}/".
 * R2 has no real folders: we list the files whose name starts with the prefix and delete them.
 * Each list returns 1000 files at most, so we repeat until there are no more files.
 * @param prefix Start of the file names. Must end with "/" so "avatars/12/" doesn't also delete "avatars/123/"
 * @returns Number of deleted files
 */
export default async function deleteR2Folder(prefix: string): Promise<number> {
    // Safety check: a wrong prefix ("", "avatars/", "avatars//") would delete the files of other users.
    // It must be like "folder/id/": ends with "/" and has at least 2 parts, none empty
    const parts = prefix.split('/').slice(0, -1)
    if (!prefix.endsWith('/') || parts.length < 2 || parts.some(part => part.trim() === '' || part === 'null' || part === 'undefined')) {
        throw new Error(`Invalid R2 folder: "${prefix}"`)
    }

    const { s3, bucket } = getR2()
    let deleted = 0
    let continuationToken: string | undefined = undefined

    do {
        const list: any = await s3.send(new ListObjectsV2Command({
            Bucket: bucket,
            Prefix: prefix,
            ContinuationToken: continuationToken,
        }))

        const keys: { Key: string }[] = (list.Contents ?? []).map((file: any) => ({ Key: file.Key }))
        if (keys.length > 0) {
            await s3.send(new DeleteObjectsCommand({
                Bucket: bucket,
                Delete: { Objects: keys, Quiet: true },
            }))
            deleted += keys.length
        }

        continuationToken = list.IsTruncated ? list.NextContinuationToken : undefined
    } while (continuationToken)

    return deleted
}
