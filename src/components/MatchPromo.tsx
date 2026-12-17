// Client component: it passes a function (onSwipe) to MatchCard, and a server component (Community) can't do that
'use client'
import React from 'react'
import Link from 'next/link'
import MatchCard from './MatchCard'
import { MatchCandidate } from '@/types/MatchCandidate'

// Fake profile shown in the promo card, with local images so it doesn't depend on any real user
const DEMO_CANDIDATE: MatchCandidate = {
    user_id: 'demo',
    user_name: 'MiaXX',
    user_avatar: '/avatarImages/lady_maria.jpg',
    user_banner: '/bannerImages/night_city.jpg',
    user_bio: "Soulslike enjoyer. Looking for a co-op partner who won't rage quit.",
    user_location: 'Barcelona, ES',
    common_games: 7,
    affinity: 0,
    shared_games: [
        { game_id: 1, game_name: 'Elden Ring', game_base_image: '/staticImages/gameCovers/cover_elden_ring.jpg', favourite: false },
        { game_id: 2, game_name: "Baldur's Gate 3", game_base_image: '/staticImages/gameCovers/cover_baldurs_gate3.jpg', favourite: false },
        { game_id: 3, game_name: 'Hollow Knight: Silksong', game_base_image: '/staticImages/gameCovers/cover_hollow_knight_silksong.jpg', favourite: true },
        { game_id: 4, game_name: 'Monster Hunter: World', game_base_image: '/staticImages/gameCovers/cover_monster_hunter_world.jpg', favourite: false },
        { game_id: 5, game_name: 'Cyberpunk 2077', game_base_image: '/staticImages/gameCovers/cover_cyberpunk2077.jpg', favourite: false },
    ],
    favourite_in_common: null,
    top_shared_game: null,
    hours_together: 0,
    total_hours: 1286,
    games_all: 74,
    games_playing: 5,
    games_completed: 31,
    total_reviews: 18,
    total_lists: 4,
    most_played: { game_id: 1, game_name: 'Elden Ring', game_base_image: '/staticImages/gameCovers/cover_elden_ring.jpg', hours_played: 312 },
}

const STEPS = ['Swipe players', 'Games in common first', "It's a match: start chatting"]

type Props = {
    // Where the button goes: /match with session, /signup in the landing page
    href: string
}

// Banner that promotes the matchmaking, used in Community and in the landing page
export default function MatchPromo({ href }: Props) {
    return (
        <div className="relative isolate overflow-hidden rounded-3xl border border-edge bg-void px-6 py-12 sm:px-10 lg:px-16 lg:py-16">
            {/* Background glows */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
                <div className="absolute inset-0 bg-[radial-gradient(45%_60%_at_0%_100%,rgba(34,197,94,0.16),transparent_70%)]" />
                <div className="absolute inset-0 bg-[radial-gradient(40%_55%_at_75%_0%,rgba(34,197,94,0.14),transparent_70%)]" />
            </div>

            <div className="grid items-center gap-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-10">
                {/* Text */}
                <div>
                    <span className="inline-flex rounded-full border border-green-500/40 bg-green-500/10 px-4 py-1 text-sm font-medium text-green-400">New</span>
                    <h2 className="mt-6 text-display-lg font-black tracking-tight whitespace-nowrap">
                        <span className="bg-linear-to-r from-green-400 to-lime-400 bg-clip-text text-transparent">MATCH</span>making
                    </h2>
                    <p className="mt-6 max-w-[30ch] text-xl text-smoke text-pretty sm:text-2xl">Find players with the same taste in games as you, and play together.</p>

                    <ol className="mt-8 flex flex-col gap-3">
                        {STEPS.map((step, index) => (
                            <li key={step} className="flex items-center gap-4">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-edge bg-white/[0.03] text-sm font-semibold text-green-400">{index + 1}</span>
                                <span className="text-lg font-medium">{step}</span>
                            </li>
                        ))}
                    </ol>

                    <Link href={href}
                        className="mt-10 inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-green-500 to-lime-500 px-8 py-4 text-xl font-semibold shadow-lg shadow-green-900/40 transition duration-300 hover:scale-[1.03] hover:from-green-500 hover:to-lime-600">
                        Find your duo
                        <svg aria-hidden="true" className="h-5 w-5 stroke-current" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></svg>
                    </Link>
                </div>

                {/* Demo card, only decorative: pointer-events-none so it can't be dragged */}
                {/* Size of the card once scaled: 28x40rem (the size of the match page) x 0.65 on mobile and x 0.875 from sm */}
                <div aria-hidden="true" className="pointer-events-none relative mx-auto mb-8 h-[26rem] w-[18.2rem] sm:h-[35rem] sm:w-[24.5rem]">
                    {/* Second card behind, like the stack of the match page */}
                    <div className="absolute inset-0 -translate-x-6 translate-y-3 rotate-[1deg] rounded-3xl border border-white/5 bg-zinc-900/60" />

                    <div className="relative h-full w-full rotate-[4deg]">
                        {/* The card is drawn at the size of the match page and then scaled down. If it were drawn smaller,
                            the stat boxes would be too short and their labels would be cut */}
                        <div className="absolute top-0 left-0 h-[40rem] w-[28rem] origin-top-left scale-[0.65] sm:scale-[0.875]">
                            <MatchCard candidate={DEMO_CANDIDATE} isTop forcedSwipe={null} onSwipe={() => {}} />
                            {/* The LIKE stamp of the card only shows while dragging, so here it is drawn fixed */}
                            <div className="absolute top-8 left-6 z-20 -rotate-12 rounded-lg border-4 border-green-400 bg-black/40 px-3 py-1 text-3xl font-black tracking-wider text-green-400">
                                LIKE
                            </div>
                        </div>
                    </div>

                    {/* Pass / like buttons, same style as the match page */}
                    <div className="absolute -bottom-8 left-1/2 z-30 flex -translate-x-1/2 items-center gap-6">
                        <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-zinc-900 text-rose-500 shadow-lg">
                            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                        </span>
                        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-linear-to-r from-green-500 to-lime-500 shadow-lg shadow-green-900/40">
                            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" /></svg>
                        </span>
                    </div>
                </div>
            </div>
        </div>
    )
}
