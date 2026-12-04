import { pool } from "@/util/postgres";

/**
 * Gets the count of lists created by the user (all of them, also the private ones: it's only a number).
 * @param userName User name
 * @returns Total lists as number
 */
export default async function getUserTotalLists(userName: string | undefined): Promise<number> {
  if (!userName) {
    console.warn("Parameter userName not found.");
    return 0;
  }

  try {
    const res = await pool.query(
      `SELECT COUNT(1)::int
       FROM list lst
       INNER JOIN users usr ON usr.user_id = lst.user_id
       WHERE usr.user_name = $1`,
      [userName]
    );

    return res.rows[0].count;
  } catch (error) {
    console.error("Error fetching total user lists:", error);
    return 0;
  }
}
