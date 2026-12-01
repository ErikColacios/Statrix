"use server"
import { SimilarGame } from "@/types/SimilarGame"

const LIMIT = 12

/**
 * Gets popular games with the same genres as a game, for the "Similar games" section of the game page.
 * First it looks for games with all the genres; if there are not enough, games with any of them.
 * @param gameId The game to leave out of the results
 * @param genreIds The genres of the game
 */
export default async function getSimilarGamesIGDB(gameId: number, genreIds: number[]): Promise<SimilarGame[]> {
  const ids = genreIds.filter((id) => Number.isInteger(id))
  if (!Number.isInteger(Number(gameId)) || ids.length === 0) return []

  async function queryGames(genreFilter: string, excludeIds: number[]): Promise<SimilarGame[]> {
    const exclude = [Number(gameId), ...excludeIds].join(",")
    const res = await fetch("https://api.igdb.com/v4/games", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Client-ID": process.env.CLIENT_ID!,
        Authorization: `Bearer ${process.env.BEARER}`,
        "Content-Type": "text/plain",
      },
      // game_type 0 = main games (no DLCs, bundles, remasters...). Sorted by the number of ratings, so the known games come first
      body: `fields id, name, cover.image_id;
        where genres = ${genreFilter} & id != (${exclude}) & cover != null & game_type = 0 & total_rating_count > 50;
        sort total_rating_count desc; limit ${LIMIT};`,
      next: { revalidate: 60 * 60 * 24 }, // The similar games barely change, so they are cached for a day
    })
    const data = await res.json()

    // On error IGDB returns an object instead of an array
    if (!Array.isArray(data)) {
      console.error("IGDB similar games query failed:", data)
      return []
    }
    return data
  }

  try {
    // [a,b] = has all the genres, (a,b) = has any of them
    const sameGenres = await queryGames(`[${ids.join(",")}]`, [])
    if (sameGenres.length >= LIMIT || ids.length === 1) return sameGenres

    const anyGenre = await queryGames(`(${ids.join(",")})`, sameGenres.map((game) => game.id))
    return [...sameGenres, ...anyGenre].slice(0, LIMIT)
  } catch (error) {
    console.error("Error fetching similar games:", error)
    return []
  }
}
