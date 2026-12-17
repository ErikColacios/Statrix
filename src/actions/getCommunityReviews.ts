"use server";
import { pool } from "@/util/postgres";
import getSessionUser from "./getSessionUser";
import { ReviewMode } from "@/enums/ReviewMode";

const MAX_LIMIT = 30;

/**
 * Gets the latest reviews of the whole community.
 * @param reviewMode RECENT orders from newest to oldest, POPULAR by likes (ties go to the newest)
 * @param limit How many reviews to return, between 1 and MAX_LIMIT
 * @returns The reviews with their author, game, likes and if the current user liked them
 */
export default async function getCommunityReviews(reviewMode: ReviewMode, limit: number = MAX_LIMIT) {
  const session: any = await getSessionUser();
  const userId: string | undefined = session?.user?.id;

  if (!userId) {
    return { success: false, message: "No user session found.", reviews: [] };
  }

  // Only these two fixed strings end up in the query, never a value from the client
  const orderBy = reviewMode === ReviewMode.POPULAR
    ? "likes DESC, rev.review_date DESC"
    : "rev.review_date DESC";

  try {
    const res = await pool.query(
      `SELECT rev.review_id, rev.user_id, rev.user_name, usr.user_avatar, rev.game_id, rev.game_name, rev.game_base_image,
              rev.body, rev.review_date, rev.game_score,
              COUNT(revlikes.review_id)::int AS likes,
              MAX(CASE WHEN revlikes.user_id = $1 THEN 1 ELSE 0 END) AS liked_by_user
       FROM reviews rev
       LEFT OUTER JOIN review_likes revlikes ON rev.review_id = revlikes.review_id
       LEFT OUTER JOIN users usr ON usr.user_id = rev.user_id
       GROUP BY rev.review_id, rev.user_id, rev.user_name, usr.user_avatar, rev.game_id, rev.game_name, rev.game_base_image,
                rev.body, rev.review_date, rev.game_score
       ORDER BY ${orderBy}
       LIMIT $2;`,
      // The limit comes from the client, so it is kept between 1 and MAX_LIMIT
      [userId, Math.min(Math.max(Math.floor(limit) || MAX_LIMIT, 1), MAX_LIMIT)]
    );

    const reviews: CommunityReview[] = res.rows;
    return { success: true, message: "Reviews loaded.", reviews };

  } catch (error) {
    console.error("Error fetching community reviews:", error);
    return { success: false, message: "There was an error loading the reviews.", reviews: [] };
  }
}
