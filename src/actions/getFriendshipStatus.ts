"use server";
import { pool } from "@/util/postgres";
import getSessionUser from "./getSessionUser";
import { FriendshipStatus } from "@/enums/FriendshipStatus";

/**
 * Friendship between the session user and another user, in any direction.
 * @param otherUserId Id of the other user (e.g. the owner of the profile being visited)
 * @returns The status and who sent the request, or status NONE if there is no friendship
 */
export default async function getFriendshipStatus(otherUserId: string): Promise<{ status: FriendshipStatus, isRequester: boolean }> {
    const session: any = await getSessionUser();
    const userId: string | undefined = session?.user?.id;

    if (!userId || !otherUserId || String(userId) === String(otherUserId)) {
        return { status: FriendshipStatus.NONE, isRequester: false };
    }

    try {
        const { rows } = await pool.query(
            `SELECT requester_id, status FROM user_friendships
             WHERE (requester_id = $1 AND addressee_id = $2) OR (requester_id = $2 AND addressee_id = $1)
             LIMIT 1`,
            [userId, otherUserId]
        );
        if (rows.length === 0) {
            return { status: FriendshipStatus.NONE, isRequester: false };
        }
        return { status: rows[0].status as FriendshipStatus, isRequester: String(rows[0].requester_id) === String(userId) };
    } catch (error) {
        console.error("Error getting friendship status:", error);
        return { status: FriendshipStatus.NONE, isRequester: false };
    }
}
