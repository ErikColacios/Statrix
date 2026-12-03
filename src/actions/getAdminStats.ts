"use server";
import { pool } from "@/util/postgres";
import requireRole from "@/util/requireRole";
import { UserRole } from "@/enums/UserRole";

export type AdminStats = {
    totalUsers: number
    newUsersLast7Days: number
    activeUsersLast7Days: number
    activeUsersLast30Days: number
    unverifiedUsers: number
    steamUsers: number
    totalTrackedGames: number
    avgGamesPerUser: number
}

/**
 * Global numbers for the admin dashboard. Only admins can get them.
 * Active users are the ones with game activity (status, score, hours...) in user_game_activity,
 * so users that only browse or chat are not counted.
 */
export default async function getAdminStats(): Promise<{ success: boolean, message: string, stats?: AdminStats }> {
    const adminId = await requireRole(UserRole.ADMIN);
    if (!adminId) {
        return { success: false, message: "Forbidden." };
    }

    try {
        // COUNT returns a bigint, which pg gives as a string
        const res = await pool.query(
            `SELECT
                (SELECT COUNT(*) FROM users) AS total_users,
                (SELECT COUNT(*) FROM users WHERE user_creationdate >= NOW() - INTERVAL '7 days') AS new_users_7_days,
                (SELECT COUNT(*) FROM users WHERE user_email_verified = false) AS unverified_users,
                (SELECT COUNT(*) FROM users WHERE user_steam_id IS NOT NULL) AS steam_users,
                (SELECT COUNT(DISTINCT user_id) FROM user_game_activity WHERE action_date >= NOW() - INTERVAL '7 days') AS active_users_7_days,
                (SELECT COUNT(DISTINCT user_id) FROM user_game_activity WHERE action_date >= NOW() - INTERVAL '30 days') AS active_users_30_days,
                (SELECT COUNT(*) FROM user_videogame) AS total_tracked_games`
        );

        const row = res.rows[0];
        const totalUsers = Number(row.total_users);
        const totalTrackedGames = Number(row.total_tracked_games);

        return {
            success: true,
            message: "Stats loaded.",
            stats: {
                totalUsers,
                newUsersLast7Days: Number(row.new_users_7_days),
                activeUsersLast7Days: Number(row.active_users_7_days),
                activeUsersLast30Days: Number(row.active_users_30_days),
                unverifiedUsers: Number(row.unverified_users),
                steamUsers: Number(row.steam_users),
                totalTrackedGames,
                avgGamesPerUser: totalUsers > 0 ? totalTrackedGames / totalUsers : 0,
            },
        };
    } catch (error) {
        console.error("Error getting admin stats:", error);
        return { success: false, message: "Error getting admin stats." };
    }
}
