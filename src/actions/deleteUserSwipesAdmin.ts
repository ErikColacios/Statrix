"use server";
import { pool } from "@/util/postgres";
import requireRole, { logAdminAction } from "@/util/requireRole";
import { UserRole } from "@/enums/UserRole";

/**
 * Deletes the Match swipes of the session admin: the ones they made and the ones they received.
 * Useful to test the Match page again from the admin account without affecting other users.
 * Matches already made (friendships and chat rooms) are kept.
 */
export default async function deleteUserSwipesAdmin(): Promise<{ success: boolean, message: string }> {
    const adminId = await requireRole(UserRole.ADMIN);
    if (!adminId) {
        return { success: false, message: "Forbidden." };
    }

    try {
        const res = await pool.query(
            `DELETE FROM user_swipes WHERE swiper_id = $1 OR target_id = $1`,
            [adminId]
        );
        const deleted: number = res.rowCount ?? 0;

        await logAdminAction(adminId, "reset_own_swipes", adminId, { deleted });
        return { success: true, message: `${deleted} ${deleted === 1 ? "swipe" : "swipes"} deleted.` };
    } catch (error) {
        console.error("Error deleting admin swipes:", error);
        return { success: false, message: "Error deleting the swipes." };
    }
}
