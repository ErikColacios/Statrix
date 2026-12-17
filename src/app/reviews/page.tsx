import React from 'react'
import Link from 'next/link'
import getCommunityReviews from '@/actions/getCommunityReviews'
import getSessionUser from '@/actions/getSessionUser'
import BackLink from '@/components/BackLink'
import CommunityReviewCard from '@/components/CommunityReviewCard'
import { ReviewMode } from '@/enums/ReviewMode'

type Props = {
    searchParams: { sort?: string }
}

export default async function Reviews({ searchParams }: Props) {
    // The order lives in the URL (?sort=popular), so it survives a reload and can be shared. Recent by default
    const reviewMode = searchParams.sort === 'popular' ? ReviewMode.POPULAR : ReviewMode.RECENT
    const [{ reviews }, session] = await Promise.all([getCommunityReviews(reviewMode), getSessionUser()])

    return (
        <div className="relative isolate w-full min-w-0 px-4 pt-28 pb-16 md:pt-32">
            {/* Background glows */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[30rem]">
                <div className="absolute inset-0 bg-[radial-gradient(50%_60%_at_30%_0%,rgba(34,197,94,0.14),transparent_72%)]" />
                <div className="absolute inset-0 bg-[radial-gradient(30%_40%_at_85%_10%,rgba(163,230,53,0.07),transparent_70%)]" />
            </div>

            <BackLink href="/community">Back to Community</BackLink>

            <h1 className="mt-6 text-display-md font-semibold headline-sheen">Reviews</h1>

            {/* Sort buttons */}
            <div className="mt-8 mb-6 flex items-center gap-2 border-b border-edge pb-4">
                <Link
                    href="/reviews"
                    className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium transition ${reviewMode === ReviewMode.RECENT ? 'border-green-500/50 bg-green-500/15 text-green-300' : 'border-edge bg-white/[0.03] text-smoke hover:border-green-500/40 hover:text-snow'}`}>
                    {/* Clock icon, stroke-current so it takes the color of the button text */}
                    <svg aria-hidden="true" className="h-4 w-4 stroke-current" fill="none" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
                    Recent
                </Link>
                <Link
                    href="/reviews?sort=popular"
                    className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium transition ${reviewMode === ReviewMode.POPULAR ? 'border-green-500/50 bg-green-500/15 text-green-300' : 'border-edge bg-white/[0.03] text-smoke hover:border-green-500/40 hover:text-snow'}`}>
                    {/* Flame icon, stroke-current so it takes the color of the button text */}
                    <svg aria-hidden="true" className="h-4 w-4 stroke-current" fill="none" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M12 3c.5 3-1.5 4.5-3 6.5S7 13 7 15a5 5 0 0 0 10 0c0-2.5-1.5-4-2.5-5.5-.5 1.5-1.5 2-2.5 2 1-2.5.5-6 0-8.5Z" /></svg>
                    Popular
                </Link>
            </div>

            {reviews.length === 0 && (
                <div className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-edge bg-white/[0.02] px-4 py-14 text-center">
                    <p className="font-semibold">No reviews yet</p>
                    <p className="text-sm text-smoke">When players start reviewing games, you will see them here.</p>
                </div>
            )}

            <div className="grid gap-5 lg:grid-cols-2">
                {reviews.map((review: CommunityReview) => (
                    <CommunityReviewCard key={review.review_id} review={review} isLogged={!!session} from="reviews" />
                ))}
            </div>
        </div>
    )
}
