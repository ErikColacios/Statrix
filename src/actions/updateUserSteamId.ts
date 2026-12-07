"use server";
import { pool } from "@/util/postgres";
import getSessionUser from "./getSessionUser";

export default async function updateUserSteamId(steamId: string | null): Promise<{ success: boolean, message: string }> {
    const session: any = await getSessionUser();
    const userId: string | undefined = session?.user?.id;

    // Without a session there is no user to connect (e.g. the Steam login ended in another browser or app)
    if (!userId) {
        return { success: false, message: "No user session found." };
    }

    try {
        await pool.query(
            `UPDATE users
             SET user_steam_id = $1
             WHERE user_id = $2`,
            [steamId, userId]
        );
        return { success: true, message: "Steam id updated." };
    } catch (error) {
        console.error("Error updating user steam id:", error);
        return { success: false, message: "Error updating user steam id." };
    }
}
