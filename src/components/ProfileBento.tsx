"use client"
import React, { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import { GameStatus } from "@/enums/GameStatus"
import getUserGamesByStatus, { ProfileGame } from "@/actions/getUserGamesByStatus"

type GamesFilter = "All" | GameStatus.PLAYING | GameStatus.COMPLETED

// Games shown at first and each time "Show more" is clicked (some Steam libraries have thousands of games)
const PAGE_SIZE = 48

type Props = {
    userName: string
    gamesAll: number
    gamesPlaying: number
    gamesCompleted: number
    profileWidget: React.ReactNode     // Already has its own grid classes (lg:col-span-7)
    mostPlayedWidget: React.ReactNode
    lastReviewWidget: React.ReactNode
    children: React.ReactNode          // The widgets below (favourite games, activity, lists)
}

/**
 * Bento grid of the profile. Clicking the All games / Playing / Completed widgets hides the widgets
 * below with an animation and shows the games of that status in their place.
 */
export default function ProfileBento({ userName, gamesAll, gamesPlaying, gamesCompleted, profileWidget, mostPlayedWidget, lastReviewWidget, children }: Props) {
    const [selected, setSelected] = useState<GamesFilter | null>(null)
    const [games, setGames] = useState<ProfileGame[]>([])
    const [isLoading, setIsLoading] = useState<boolean>(false)
    const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE)

    // Games already loaded of each filter, so switching between them doesn't call the server again
    const cache = useRef<Partial<Record<GamesFilter, ProfileGame[]>>>({})
    const panelRef = useRef<HTMLDivElement>(null)
    const lastRequested = useRef<GamesFilter | null>(null)

    async function selectFilter(filter: GamesFilter) {
        // Clicking the selected widget again closes the list
        if (selected === filter) {
            setSelected(null)
            return
        }

        setSelected(filter)
        setVisibleCount(PAGE_SIZE)

        const cached = cache.current[filter]
        if (cached) {
            lastRequested.current = filter
            setGames(cached)
            setIsLoading(false)
            return
        }

        setIsLoading(true)
        lastRequested.current = filter
        const response = await getUserGamesByStatus(userName, filter)
        cache.current[filter] = response.games
        // If the user has clicked another widget while loading, this answer is not shown
        if (lastRequested.current !== filter) return
        setGames(response.games)
        setIsLoading(false)
    }

    // On small screens the list is far below the widgets, so we scroll to it
    useEffect(() => {
        if (selected && window.innerWidth < 1024) {
            panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
        }
    }, [selected])

    const filters = [
        { filter: "All" as GamesFilter, label: "All games", count: gamesAll },
        { filter: GameStatus.PLAYING as GamesFilter, label: "Playing", count: gamesPlaying },
        { filter: GameStatus.COMPLETED as GamesFilter, label: "Completed", count: gamesCompleted },
    ]
    const selectedInfo = filters.find(f => f.filter === selected)

    return (
        <div className="grid gap-3 lg:grid-cols-12">
            {profileWidget}

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3 lg:col-span-5 lg:grid-rows-3">
                <StatWidget label="All games" count={gamesAll} color="text-white" glow="" isSelected={selected === "All"} isDimmed={selected !== null && selected !== "All"}
                    onClick={() => selectFilter("All")} />
                {mostPlayedWidget}
                {lastReviewWidget}
                <StatWidget label="Playing" count={gamesPlaying} color="text-blue-400" glow="bg-blue-500/15" isSelected={selected === GameStatus.PLAYING} isDimmed={selected !== null && selected !== GameStatus.PLAYING}
                    onClick={() => selectFilter(GameStatus.PLAYING)} />
                <StatWidget label="Completed" count={gamesCompleted} color="text-green-400" glow="bg-green-500/15" isSelected={selected === GameStatus.COMPLETED} isDimmed={selected !== null && selected !== GameStatus.COMPLETED}
                    onClick={() => selectFilter(GameStatus.COMPLETED)} />
            </div>

            {/* The widgets below and the games list swap places with an animation */}
            <AnimatePresence mode="wait" initial={false}>
                {selected === null
                    ? <motion.div key="widgets" className="grid gap-3 lg:col-span-12 lg:grid-cols-12"
                        initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24, scale: 0.98 }}
                        transition={{ duration: 0.25, ease: "easeOut" }}>
                        {children}
                    </motion.div>

                    : <motion.div key="games" className="lg:col-span-12 relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/40 backdrop-blur-lg p-4 sm:p-5"
                        initial={{ opacity: 0, y: 32, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 32, scale: 0.98 }}
                        transition={{ duration: 0.3, ease: "easeOut" }}>

                        {/* Header: filters and close button.
                            The ref is here and not in the motion.div: AnimatePresence reads the ref of its children (props.ref)
                            and React 18 shows a warning when this happens */}
                        <div ref={panelRef} className="flex flex-wrap items-center gap-2 scroll-mt-28">
                            <p className="mr-2 text-lg font-semibold">
                                {selectedInfo?.label} <span className="text-sm font-normal text-zinc-400">· {selectedInfo?.count} {selectedInfo?.count === 1 ? "game" : "games"}</span>
                            </p>
                            <div className="flex gap-1 p-1 rounded-xl border border-white/10 bg-white/5 text-sm">
                                {filters.map(f => (
                                    <button key={f.filter} onClick={() => selectFilter(f.filter)} disabled={selected === f.filter}
                                        className={`h-8 px-3 rounded-lg font-medium transition ${selected === f.filter ? "bg-white/10 text-white" : "text-zinc-400 hover:text-white hover:bg-white/5"}`}>
                                        {f.label}
                                    </button>
                                ))}
                            </div>
                            <button onClick={() => setSelected(null)} aria-label="Close games list"
                                className="ml-auto flex items-center justify-center w-9 h-9 rounded-full text-zinc-400 transition hover:text-white hover:bg-white/10">
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                            </button>
                        </div>

                        {/* Games */}
                        {isLoading
                            ? <div className="mt-4 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
                                {Array.from({ length: 16 }, (_, i) => (
                                    <div key={i} className="aspect-3/4 rounded-xl bg-white/5 animate-pulse" />
                                ))}
                            </div>
                            : games.length === 0
                                ? <div className="mt-4 flex h-40 items-center justify-center rounded-2xl border border-dashed border-white/15 text-sm text-zinc-400">
                                    No games here yet...
                                </div>
                                : <>
                                    <div className="mt-4 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
                                        {games.slice(0, visibleCount).map((game, index) => (
                                            // Each cover appears a bit after the previous one (only the first ones, so big lists don't take long)
                                            <motion.div key={`${selected}-${game.game_id}`}
                                                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                                                transition={{ duration: 0.25, delay: index < 24 ? index * 0.02 : 0 }}>
                                                <Link href={`/gamePage/${game.game_id}`} title={game.game_name}
                                                    className="group relative block aspect-3/4 rounded-xl overflow-hidden ring-1 ring-white/10 bg-zinc-800 transition hover:ring-green-500/60">
                                                    <img src={game.game_base_image?.replace("t_720p", "t_cover_big")} alt={game.game_name} loading="lazy"
                                                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                                                    <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/20 to-transparent opacity-80 transition group-hover:opacity-100" />

                                                    {/* Score */}
                                                    {Number(game.score) > 0 &&
                                                        <span className={`absolute top-1.5 left-1.5 min-w-7 h-7 px-1 flex items-center justify-center rounded-full bg-black/70 border text-xs font-bold
                                                            ${game.score >= 8 ? "border-green-500/60 text-green-400" : game.score >= 4 ? "border-yellow-500/60 text-yellow-400" : "border-rose-500/60 text-rose-400"}`}>
                                                            {game.score}
                                                        </span>}
                                                    {game.favourite &&
                                                        <span className="absolute top-1.5 right-2 text-sm text-yellow-400 drop-shadow">★</span>}

                                                    {/* Name and hours */}
                                                    <div className="absolute inset-x-0 bottom-0 p-2">
                                                        <p className="text-xs font-semibold leading-tight line-clamp-2 group-hover:text-green-400">{game.game_name}</p>
                                                        {Number(game.hours_played) > 0 &&
                                                            <p className="mt-0.5 text-[11px] text-zinc-400">{game.hours_played} h</p>}
                                                    </div>
                                                </Link>
                                            </motion.div>
                                        ))}
                                    </div>

                                    {visibleCount < games.length &&
                                        <div className="mt-4 flex justify-center">
                                            <button onClick={() => setVisibleCount(c => c + PAGE_SIZE)}
                                                className="h-10 px-5 rounded-xl border border-white/10 bg-white/5 text-sm font-medium text-zinc-300 transition hover:text-white hover:bg-white/10">
                                                Show more ({games.length - visibleCount} left)
                                            </button>
                                        </div>}
                                </>
                        }
                    </motion.div>
                }
            </AnimatePresence>
        </div>
    )
}

// Widget with the number of games of a status. It's a button that opens the list of those games
function StatWidget({ label, count, color, glow, isSelected, isDimmed, onClick }: {
    label: string, count: number, color: string, glow: string, isSelected: boolean, isDimmed: boolean, onClick: () => void
}) {
    return (
        <button onClick={onClick} aria-pressed={isSelected} aria-label={`${isSelected ? "Hide" : "Show"} ${label.toLowerCase()}`}
            className={`group relative overflow-hidden rounded-2xl border bg-zinc-900/40 backdrop-blur-lg flex flex-col justify-between p-4 text-left transition duration-300 hover:-translate-y-0.5
            ${isSelected ? "border-white/40 bg-white/10 ring-1 ring-white/20" : "border-white/10 hover:border-white/25"}
            ${isDimmed ? "opacity-50 hover:opacity-100" : ""}`}>
            {glow && <div aria-hidden="true" className={`absolute -right-10 -top-10 h-32 w-32 rounded-full blur-2xl ${glow}`} />}
            <div className="relative flex items-center justify-between gap-2">
                <p className="text-sm text-zinc-400">{label}</p>
                {/* Arrow that shows the widget can be opened */}
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                    className={`text-zinc-500 transition duration-300 group-hover:text-white ${isSelected ? "rotate-180 text-white" : ""}`}><path d="m6 9 6 6 6-6" /></svg>
            </div>
            <p className={`relative mt-2 text-5xl sm:text-6xl font-bold ${color}`}>{count}</p>
        </button>
    )
}
