// Game that the session user and a match candidate have in common
export type SharedGame = {
    game_id: number,
    game_name: string,
    game_base_image: string,
    favourite: boolean,
}

// A shared game highlighted in the match story, with the hours of both users in it
export type SharedGameHighlight = {
    game_id: number,
    game_name: string,
    game_base_image: string,
    hours_together: number,
}

// User shown in the match page, ordered by affinity with the session user
export type MatchCandidate = {
    user_id: string,
    user_name: string,
    user_avatar: string | null,
    user_banner: string | null,
    user_bio: string | null,
    user_location: string | null,
    common_games: number,
    affinity: number,
    shared_games: SharedGame[],
    // Used by the match story (MatchStory)
    favourite_in_common: SharedGameHighlight | null,  // A game that both users have as favourite
    top_shared_game: SharedGameHighlight | null,      // The shared game with more hours between both users
    hours_together: number,                           // Hours of both users in all their shared games
    // Stats of the whole library of the candidate
    total_hours: number,
    games_all: number,
    games_playing: number,
    games_completed: number,
    total_reviews: number,
    total_lists: number,
    most_played: {
        game_id: number,
        game_name: string,
        game_base_image: string,
        hours_played: number,
    } | null,
}
