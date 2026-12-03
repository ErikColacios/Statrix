import { pool } from "@/util/postgres";
import getSessionUser from "@/actions/getSessionUser";
import { UserRole } from "@/enums/UserRole";

// Permission level of each role: a role has access to everything of the roles below it
const ROLE_LEVEL: Record<UserRole, number> = {
    [UserRole.USER]: 0,
    [UserRole.MODERATOR]: 1,
    [UserRole.ADMIN]: 2,
};

/**
 * Checks that the session user has at least the given role (an admin passes a moderator check).
 * The role is always read from the database, never from the session token, so a role change
 * takes effect immediately.
 * Must be called at the start of every admin/moderator server action and page.
 * This file is NOT "use server" on purpose, so it can't be called directly from the client.
 * @param minRole Minimum role required
 * @returns The user's id, or null if there is no session or the user's role is not enough
 */
export default async function requireRole(minRole: UserRole): Promise<string | null> {
    const session: any = await getSessionUser();
    const userId: string | undefined = session?.user?.id;

    if (!userId) {
        return null;
    }

    try {
        const res = await pool.query(`SELECT role FROM users WHERE user_id = $1`, [userId]);
        const userLevel: number | undefined = ROLE_LEVEL[res.rows[0]?.role as UserRole];

        if (userLevel === undefined || userLevel < ROLE_LEVEL[minRole]) {
            return null;
        }
        return userId;
    } catch (error) {
        console.error("Error checking user role:", error);
        return null;
    }
}

/**
 * Saves an admin/moderator action in admin_log. Failures are only logged, they never block the action.
 * @param userId Id returned by requireRole()
 * @param action Short action name, e.g. "ban_user" or "delete_review"
 * @param targetId Id of the affected user, review, list...
 * @param details Any extra data worth keeping (previous values, reason...)
 */
export async function logAdminAction(userId: string, action: string, targetId?: string, details?: object) {
    try {
        await pool.query(
            `INSERT INTO admin_log (admin_id, action, target_id, details) VALUES ($1, $2, $3, $4)`,
            [userId, action, targetId ?? null, details ? JSON.stringify(details) : null]
        );
    } catch (error) {
        console.error("Error saving admin log:", error);
    }
}
