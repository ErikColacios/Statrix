"use server"
import { pool } from "@/util/postgres";
import { GameStatus } from "@/enums/GameStatus";

export type ProfileGame = {
    game_id: number,
    game_name: string,
    game_base_image: string,
    score: number,
    hours_played: number,
    status: GameStatus,
    favourite: boolean,
}

/**
 * Gets the games of a user shown in his profile, filtered by status.
 * Only public columns are selected, because server actions can be called from the browser.
 * @param userName User name of the profile
 * @param status "All" for all the games, or Playing / Completed
 */
export default async function getUserGamesByStatus(userName: string, status: "All" | GameStatus.PLAYING | GameStatus.COMPLETED): Promise<{ success: boolean, message: string, games: ProfileGame[] }> {
    if (!userName) {
        return { success: false, message: "The parameter userName is mandatory", games: [] };
    }
    // The status comes from the browser, so we only accept the values that the profile uses
    if (status !== "All" && status !== GameStatus.PLAYING && status !== GameStatus.COMPLETED) {
        return { success: false, message: "Invalid status", games: [] };
    }

    try {
        // With "All" the status condition is skipped ($2 IS NULL)
        const { rows } = await pool.query(
            `SELECT uv.game_id, uv.game_name, uv.game_base_image, uv.score, uv.hours_played, uv.status, uv.favourite
             FROM user_videogame uv
             INNER JOIN users usr ON usr.user_id = uv.user_id
             WHERE usr.user_name = $1
               AND ($2::text IS NULL OR uv.status = $2)
             ORDER BY uv.score DESC, uv.hours_played DESC, uv.game_name ASC`,
            [userName, status === "All" ? null : status]
        );

        return { success: true, message: "Games found.", games: rows };
    } catch (error) {
        console.error("Error fetching user games by status:", error);
        return { success: false, message: "Error fetching the games.", games: [] };
    }
}
