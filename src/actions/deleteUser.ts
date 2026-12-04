"use server";
import { pool } from "@/util/postgres";
import getSessionUser from "./getSessionUser";
import deleteR2Folder from "@/util/deleteR2Folder";

export async function deleteUser(deleteAccountInput:string) {
  try {
    if(deleteAccountInput !== "DELETE ACCOUNT") {
      return { error: "Wrong input"};
    }
    const session:any = await getSessionUser();
    const userId:string = session?.user?.id as string;
    const userName:string = session?.user?.name as string;

    if (!userId) {
      return { error: "You must be logged in"};
    }

    await pool.query(
      `DELETE FROM users
       WHERE user_id = $1`,
      [userId]
    );
    console.log("User deleted:" + userName + " - " + userId)

    // Delete the avatar and banner images of the user in Cloudflare R2 (the current ones and any old ones left).
    // If it fails, the account is already deleted: we only log the error
    try {
      const deletedAvatars = await deleteR2Folder(`avatars/${userId}/`);
      const deletedBanners = await deleteR2Folder(`banners/${userId}/`);
      console.log(`R2 images deleted for user ${userId}: ${deletedAvatars} avatars, ${deletedBanners} banners`)
    } catch (error) {
      console.error(`Error deleting the R2 images of user ${userId}: `, error);
    }
  } catch (error) {
    console.error("Error deleting user: ", error);
    return { error: "Error deleting user"};
  }
}
