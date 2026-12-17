import React from 'react'
import Link from 'next/link'
import LikeReviewButton from './LikeReviewButton'
import UserHoverCard from './UserHoverCard'

// Same colors as the review cards of the game page
function scoreClasses(score: number) {
    if (score >= 8) return 'text-green-400 border-green-600'
    if (score >= 4) return 'text-yellow-400 border-yellow-700/80'
    if (score > 0) return 'text-rose-400 border-rose-700'
    return 'text-gray-300 border-white/10'
}

// Top line of the card, with the color of the score
function accentClasses(score: number) {
    if (score >= 8) return 'from-green-500 to-lime-400'
    if (score >= 4) return 'from-yellow-500 to-amber-400'
    if (score > 0) return 'from-rose-600 to-rose-400'
    return 'from-zinc-500 to-zinc-400'
}

type Props = {
    review: CommunityReview,
    isLogged: boolean,
    // Page the review page goes back to
    from: 'community' | 'reviews'
}

// Review card of the Community and Reviews grids
export default function CommunityReviewCard({ review, isLogged, from }: Props) {
    const score = Number(review.game_score)

    return (
        <article className="group relative flex gap-4 overflow-hidden rounded-2xl border border-edge bg-card p-4 sm:p-5 transition duration-300 hover:-translate-y-0.5 hover:border-green-500/40 hover:shadow-[0_18px_40px_-20px_rgba(34,197,94,0.35)]">
            {/* Blurred game cover behind the card, it lights up a bit on hover */}
            <img src={review.game_base_image} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-25 blur-2xl transition duration-300 group-hover:opacity-40" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-card via-card/80 to-card/30" />
            {/* Score colored line */}
            <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${accentClasses(score)}`} />

            {/* Game cover */}
            <Link href={`/gamePage/${review.game_id}`} className="relative z-10 shrink-0 self-start">
                <img src={review.game_base_image} className="w-20 h-28 sm:w-24 sm:h-34 object-cover rounded-md border border-white/10 shadow-lg shadow-black/60 transition hover:border-green-400" alt={`${review.game_name} cover`} />
            </Link>

            {/* relative: so it paints above the blurred background */}
            <div className="relative flex min-w-0 flex-1 flex-col">
                {/* Author and date */}
                <div className="flex items-center gap-2">
                    <UserHoverCard userName={review.user_name}>
                        <Link href={`/profile/${review.user_name}`} className="relative z-10 flex min-w-0 items-center gap-2 hover:text-green-400">
                            <img
                                src={review.user_avatar ? `https://media.statrix.app/avatars/${review.user_id}/${review.user_avatar}` : '/avatarImages/avatar_default.jpg'}
                                className="h-7 w-7 shrink-0 rounded-full object-cover ring-2 ring-white/10"
                                alt="User avatar" />
                            <span className="truncate text-sm font-bold">{review.user_name}</span>
                        </Link>
                    </UserHoverCard>
                    <span className="ml-auto shrink-0 text-xs text-gray-400">{new Date(review.review_date).toLocaleDateString()}</span>
                </div>

                {/* Game and score */}
                <div className="mt-3 flex items-center gap-3">
                    <h3 className="min-w-0 text-lg font-semibold line-clamp-1 group-hover:text-green-400">{review.game_name}</h3>
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-bold ${scoreClasses(score)}`}>
                        {score === 0 ? 'NS' : score}
                    </span>
                </div>

                {/* Excerpt, the full review is on its own page */}
                <p className="mt-2 text-sm text-smoke whitespace-pre-line break-words line-clamp-4">{review.body}</p>

                <div className="relative z-10 mt-auto pt-4">
                    <LikeReviewButton
                        reviewId={review.review_id}
                        gameId={review.game_id}
                        initialLikes={review.likes}
                        initialLiked={Number(review.liked_by_user) === 1}
                        isLogged={isLogged} />
                </div>
            </div>

            {/* Covers the whole card to open the review page. Cover, author and like button have z-10 to stay clickable */}
            <Link href={`/review/${review.review_id}?from=${from}`} className="absolute inset-0 rounded-2xl" aria-label={`Open ${review.user_name}'s review of ${review.game_name}`} />
        </article>
    )
}
