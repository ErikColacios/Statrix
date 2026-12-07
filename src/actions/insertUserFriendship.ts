"use server";
import { FriendshipStatus } from "../enums/FriendshipStatus";
import getSessionUser from "./getSessionUser";
import { pool } from "@/util/postgres";

/**
 * Sends a friend request from the session user to another user.
 * It's not sent if there is already a friendship between them in any direction (friends, pending or blocked).
 * A rejected request is replaced by the new one.
 */
export async function insertUserFriendship(addressee_id: string, addressee_name: string): Promise<{ success: boolean, message: string }> {
  const session: any = await getSessionUser();
  const userId: string | undefined = session?.user?.id;
  const userName: string | undefined = session?.user?.name;

  if (!userId || !userName) {
    return { success: false, message: "No user session found." };
  }
  if (!addressee_id || String(addressee_id) === String(userId)) {
    return { success: false, message: "Invalid user." };
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // A rejected request (in any direction) doesn't block a new one: it's replaced by the new request
    await client.query(
      `DELETE FROM user_friendships
       WHERE ((requester_id = $1 AND addressee_id = $2) OR (requester_id = $2 AND addressee_id = $1))
         AND status = $3`,
      [userId, addressee_id, FriendshipStatus.REJECTED]
    );

    const existing = await client.query(
      `SELECT 1 FROM user_friendships
       WHERE (requester_id = $1 AND addressee_id = $2) OR (requester_id = $2 AND addressee_id = $1)`,
      [userId, addressee_id]
    );
    if (existing.rows.length > 0) {
      await client.query("ROLLBACK");
      return { success: false, message: "There is already a friendship or request with this user." };
    }

    await client.query(
      `INSERT INTO user_friendships (requester_id, addressee_id, status, requester_name, addressee_name) VALUES ($1, $2, $3, $4, $5);`,
      [userId, addressee_id, FriendshipStatus.PENDING, userName, addressee_name]
    );
    await client.query("COMMIT");
    return { success: true, message: "Friend request sent." };
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Error inserting user friendship: ", error);
    return { success: false, message: "Error sending the friend request." };
  } finally {
    client.release();
  }
}
