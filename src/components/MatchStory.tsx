"use client"
import React, { useEffect, useRef, useState } from 'react'
import { Dialog } from 'radix-ui'
import { AnimatePresence, motion, animate } from 'framer-motion'
import FlareButton from '@/components/landing/FlareButton'
import { MatchCandidate } from '@/types/MatchCandidate'

type Slide = 'intro' | 'highlight' | 'games' | 'hours' | 'final'

// Seconds each slide is shown before going to the next one. The last one waits for the user
const SLIDE_SECONDS: Record<Slide, number> = { intro: 3.5, highlight: 5, games: 5.5, hours: 5, final: 0 }

// A press shorter than this is a tap (go to the next/previous slide), a longer one only pauses the story
const TAP_MS = 250

function formatNumber(n: number) {
    return Math.round(Number(n) || 0).toLocaleString("en-US")
}

// Witty phrase depending on how many games the users have in common
function commonGamesPhrase(commonGames: number) {
    if (commonGames <= 1) return "One game. Sometimes that's all it takes."
    if (commonGames <= 3) return "Looks like you have a few games in common"
    if (commonGames <= 9) return "Looks like you have some games in common"
    if (commonGames <= 24) return "Okay, you two clearly have the same taste"
    return "Are you sure you're not the same person?"
}

// Witty phrase for the hours that both users have played in their shared games
function hoursPhrase(hours: number) {
    const days = Math.floor(hours / 24)
    if (days < 1) return "Less than a day. Plenty of room for more."
    if (hours < 240) return `That's ${days} ${days === 1 ? 'day' : 'days'}. Totally normal.`
    if (hours < 1000) return `That's ${days} days. No regrets, right?`
    return `That's ${days} days. Your chairs have seen things.`
}

type Props = {
    candidate: MatchCandidate
    roomId: string
    myAvatarUrl: string
    onClose: () => void
}

/**
 * Full screen story shown when there is a match, like the yearly recaps of music apps:
 * a few slides with progress bars on top that go forward by themselves.
 * Tap the right side (or →) to go forward, the left side (or ←) to go back, and hold to pause.
 * The parent renders it with key={roomId}, so each match starts from the first slide.
 */
export default function MatchStory({ candidate, roomId, myAvatarUrl, onClose }: Props) {
    const highlightGame = candidate.favourite_in_common ?? candidate.top_shared_game
    // Slides without data are skipped (e.g. no hours played in the shared games)
    const slides: Slide[] = [
        'intro',
        ...(highlightGame ? ['highlight' as Slide] : []),
        ...(candidate.shared_games.length > 0 ? ['games' as Slide] : []),
        ...(candidate.hours_together > 0 ? ['hours' as Slide] : []),
        'final',
    ]

    const [current, setCurrent] = useState<number>(0)
    const [isPaused, setIsPaused] = useState<boolean>(false)
    const pressStart = useRef<number>(0)
    const slide = slides[current]

    const theirAvatarUrl = candidate.user_avatar ? `https://media.statrix.app/avatars/${candidate.user_id}/${candidate.user_avatar}` : "/avatarImages/avatar_default.jpg"

    function goNext() {
        setCurrent(c => Math.min(c + 1, slides.length - 1))
    }
    function goPrevious() {
        setCurrent(c => Math.max(c - 1, 0))
    }

    useEffect(() => {
        const lastSlide = slides.length - 1
        function handleKeyDown(e: KeyboardEvent) {
            if (e.key === 'ArrowRight') setCurrent(c => Math.min(c + 1, lastSlide))
            if (e.key === 'ArrowLeft') setCurrent(c => Math.max(c - 1, 0))
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [slides.length])

    function handlePointerDown() {
        pressStart.current = Date.now()
        setIsPaused(true)
    }

    function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
        setIsPaused(false)
        if (Date.now() - pressStart.current > TAP_MS) return

        const rect = e.currentTarget.getBoundingClientRect()
        if (e.clientX - rect.left < rect.width / 3) goPrevious()
        else goNext()
    }

    return (
        <Dialog.Root open={true} onOpenChange={(open) => { if (!open) onClose() }}>
            <Dialog.Portal>
                {/* Above the navbar, which is fixed with z-99 */}
                <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md" />

                {/* Full screen on mobile, a tall card with the flare border on bigger screens */}
                <Dialog.Content onCloseAutoFocus={(e) => e.preventDefault()}
                    className='fixed z-[101] inset-0 overflow-hidden sm:inset-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-full sm:max-w-md sm:h-[min(46rem,92dvh)]
                    sm:p-0.5 sm:rounded-3xl sm:bg-green-500/20 sm:shadow-[0_0_80px_-20px_rgba(34,197,94,0.7)]
                    data-[state=open]:animate-[dialog-content-show_200ms]'>
                    <span aria-hidden="true"
                        className="hidden sm:block absolute top-1/2 left-1/2 aspect-square w-[240%] -translate-x-1/2 -translate-y-1/2 animate-flare-rotate motion-reduce:animate-none"
                        style={{ background: "conic-gradient(from 0deg, transparent 0deg, transparent 250deg, #10b981 300deg, #a3e635 335deg, #f0fff4 355deg, transparent 360deg)" }} />

                    <Dialog.Title className='sr-only'>It&apos;s a match with {candidate.user_name}!</Dialog.Title>
                    <Dialog.Description className='sr-only'>
                        You and {candidate.user_name} liked each other. You are now friends.
                    </Dialog.Description>

                    <div className='relative h-full flex flex-col bg-void text-white sm:rounded-[22px] overflow-hidden select-none'>
                        {/* Background glows, they move a bit on each slide */}
                        <motion.div aria-hidden="true" animate={{ x: current % 2 === 0 ? -40 : 40, y: current * -20 }} transition={{ duration: 1.2, ease: 'easeInOut' }}
                            className='absolute -top-32 -left-24 w-96 h-96 rounded-full bg-green-500/20 blur-3xl pointer-events-none animate-glow-pulse' />
                        <motion.div aria-hidden="true" animate={{ x: current % 2 === 0 ? 30 : -30 }} transition={{ duration: 1.2, ease: 'easeInOut' }}
                            className='absolute -bottom-32 -right-24 w-96 h-96 rounded-full bg-lime-400/10 blur-3xl pointer-events-none animate-glow-pulse' />

                        {/* Progress bars: the current one fills in SLIDE_SECONDS and then goes to the next slide */}
                        <div className='relative z-10 flex gap-1.5 px-4 pt-4'>
                            {slides.map((s, i) => (
                                <div key={s} className='flex-1 h-1 rounded-full bg-white/20 overflow-hidden'>
                                    {i < current && <div className='h-full w-full bg-white' />}
                                    {i === current && SLIDE_SECONDS[s] > 0 &&
                                        <div key={current} className='h-full w-full bg-white origin-left'
                                            onAnimationEnd={goNext}
                                            style={{ animation: `story-progress ${SLIDE_SECONDS[s]}s linear forwards`, animationPlayState: isPaused ? 'paused' : 'running' }} />}
                                    {i === current && SLIDE_SECONDS[s] === 0 && <div className='h-full w-full bg-white' />}
                                </div>
                            ))}
                        </div>

                        <Dialog.Close aria-label='Close' onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}
                            className='absolute z-20 top-7 right-3 p-2 rounded-full text-zinc-300 transition hover:text-white hover:bg-white/10'>
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                        </Dialog.Close>

                        {/* Slides. Tap / hold area */}
                        <div className='relative flex-1 min-h-0 flex flex-col items-center justify-center px-6 pb-10 text-center cursor-pointer'
                            onPointerDown={handlePointerDown} onPointerUp={handlePointerUp} onPointerCancel={() => setIsPaused(false)} onPointerLeave={() => setIsPaused(false)}>
                            <AnimatePresence mode='wait'>
                                <motion.div key={slide} className='w-full flex flex-col items-center'
                                    initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -30, transition: { duration: 0.2 } }}
                                    transition={{ duration: 0.35, ease: 'easeOut' }}>

                                    {slide === 'intro' && <IntroSlide myAvatarUrl={myAvatarUrl} theirAvatarUrl={theirAvatarUrl} userName={candidate.user_name} />}

                                    {slide === 'highlight' && highlightGame &&
                                        <HighlightSlide game={highlightGame} isFavourite={candidate.favourite_in_common !== null} />}

                                    {slide === 'games' && <GamesSlide candidate={candidate} />}

                                    {slide === 'hours' && <HoursSlide hours={candidate.hours_together} />}

                                    {slide === 'final' &&
                                        <FinalSlide myAvatarUrl={myAvatarUrl} theirAvatarUrl={theirAvatarUrl} userName={candidate.user_name} roomId={roomId} onClose={onClose} />}
                                </motion.div>
                            </AnimatePresence>
                        </div>
                    </div>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    )
}

// 1. The two avatars crash into each other and "MATCH!" pops in
function IntroSlide({ myAvatarUrl, theirAvatarUrl, userName }: { myAvatarUrl: string, theirAvatarUrl: string, userName: string }) {
    return (
        <>
            <div className='flex items-center'>
                <motion.div initial={{ x: -160, rotate: -30, opacity: 0 }} animate={{ x: 0, rotate: -8, opacity: 1 }} transition={{ type: 'spring', stiffness: 180, damping: 14, delay: 0.1 }}
                    className='w-28 h-28 rounded-full overflow-hidden ring-4 ring-green-500 shadow-2xl shadow-green-900/60'>
                    <img src={myAvatarUrl} draggable={false} className='h-full w-full object-cover' alt='Your avatar' />
                </motion.div>
                <motion.div initial={{ x: 160, rotate: 30, opacity: 0 }} animate={{ x: 0, rotate: 8, opacity: 1 }} transition={{ type: 'spring', stiffness: 180, damping: 14, delay: 0.1 }}
                    className='-ml-5 w-28 h-28 rounded-full overflow-hidden ring-4 ring-lime-400 shadow-2xl shadow-green-900/60'>
                    <img src={theirAvatarUrl} draggable={false} className='h-full w-full object-cover' alt={`Avatar of ${userName}`} />
                </motion.div>
            </div>

            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}
                className='mt-10 text-sm font-semibold uppercase tracking-[0.3em] text-zinc-400'>
                It&apos;s a
            </motion.p>
            <motion.p initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 12, delay: 0.75 }}
                className='text-6xl sm:text-7xl font-black bg-linear-to-r from-green-400 to-lime-400 bg-clip-text text-transparent'>
                MATCH!
            </motion.p>
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3 }}
                className='mt-4 text-zinc-300'>
                You and <span className='font-semibold text-white'>{userName}</span> liked each other.
            </motion.p>
        </>
    )
}

// 2. A favourite of both users or, if there isn't one, the shared game with more hours
function HighlightSlide({ game, isFavourite }: { game: { game_name: string, game_base_image: string, hours_together: number }, isFavourite: boolean }) {
    return (
        <>
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                className='text-2xl font-bold leading-tight'>
                {isFavourite ? "You both have a soft spot for" : "Turns out you've both been pouring hours into"}
            </motion.p>

            <motion.div initial={{ opacity: 0, scale: 0.6, rotate: -12 }} animate={{ opacity: 1, scale: 1, rotate: -3 }} transition={{ type: 'spring', stiffness: 160, damping: 13, delay: 0.5 }}
                className='relative mt-8 w-44 aspect-[3/4] rounded-2xl overflow-hidden ring-2 ring-green-400/60 shadow-[0_0_60px_-10px_rgba(34,197,94,0.7)] bg-zinc-800'>
                {game.game_base_image &&
                    <img src={game.game_base_image.replace("t_720p", "t_cover_big")} draggable={false} className='h-full w-full object-cover' alt={game.game_name} />}
                {isFavourite &&
                    <span className='absolute top-2 right-2.5 text-xl text-yellow-400 drop-shadow'>★</span>}
            </motion.div>

            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }}
                className='mt-6 text-xl font-black text-green-400'>
                {game.game_name}
            </motion.p>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }}
                className='mt-2 text-sm text-zinc-400'>
                {isFavourite
                    ? "Same favourite. That's not a coincidence, that's destiny."
                    : `${formatNumber(game.hours_together)} hours between the two of you.`}
            </motion.p>
        </>
    )
}

// 3. The games in common, falling in one after another
function GamesSlide({ candidate }: { candidate: MatchCandidate }) {
    const moreGames = candidate.common_games - candidate.shared_games.length
    return (
        <>
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                className='text-2xl font-bold leading-tight'>
                {commonGamesPhrase(candidate.common_games)}
            </motion.p>

            <div className='mt-8 w-full flex justify-center gap-2'>
                {candidate.shared_games.map((game, i) => (
                    <motion.div key={game.game_id} title={game.game_name}
                        initial={{ opacity: 0, y: -60, rotate: i % 2 === 0 ? -10 : 10 }} animate={{ opacity: 1, y: 0, rotate: 0 }}
                        transition={{ type: 'spring', stiffness: 220, damping: 15, delay: 0.5 + i * 0.12 }}
                        className='relative w-1/5 max-w-20 aspect-[3/4] rounded-lg overflow-hidden ring-1 ring-white/15 bg-zinc-800 shadow-lg shadow-green-900/40'>
                        {game.game_base_image &&
                            <img src={game.game_base_image.replace("t_720p", "t_cover_big")} draggable={false} className='h-full w-full object-cover' alt={game.game_name} />}
                        {game.favourite &&
                            <span className='absolute top-0.5 right-1 text-[10px] text-yellow-400 drop-shadow'>★</span>}
                    </motion.div>
                ))}
            </div>

            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 + candidate.shared_games.length * 0.12 }}
                className='mt-6 text-sm text-zinc-400'>
                <span className='font-semibold text-green-400'>{candidate.common_games} {candidate.common_games === 1 ? 'game' : 'games'}</span> in common
                {moreGames > 0 && <> · and {moreGames} more you&apos;ll have to discover</>}
            </motion.p>
        </>
    )
}

// 4. The hours of both users in their shared games, counting up
function HoursSlide({ hours }: { hours: number }) {
    const [shown, setShown] = useState<number>(0)

    useEffect(() => {
        const controls = animate(0, hours, { duration: 1.8, delay: 0.5, ease: 'easeOut', onUpdate: (value) => setShown(value) })
        return () => controls.stop()
    }, [hours])

    return (
        <>
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                className='text-2xl font-bold leading-tight'>
                Together, you&apos;ve spent
            </motion.p>
            <p className='mt-6 text-7xl sm:text-8xl font-black bg-linear-to-r from-green-400 to-lime-400 bg-clip-text text-transparent'>
                {formatNumber(shown)}
            </p>
            <p className='text-xl font-bold'>hours</p>
            <p className='mt-1 text-sm text-zinc-400'>playing the same games</p>
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.4 }}
                className='mt-8 text-base font-semibold text-green-400'>
                {hoursPhrase(hours)}
            </motion.p>
        </>
    )
}

// 5. Call to action
function FinalSlide({ myAvatarUrl, theirAvatarUrl, userName, roomId, onClose }: {
    myAvatarUrl: string, theirAvatarUrl: string, userName: string, roomId: string, onClose: () => void
}) {
    return (
        <>
            <div className='flex items-center'>
                <div className='w-20 h-20 rounded-full overflow-hidden ring-4 ring-green-500 -rotate-6'>
                    <img src={myAvatarUrl} draggable={false} className='h-full w-full object-cover' alt='Your avatar' />
                </div>
                <div className='-ml-4 w-20 h-20 rounded-full overflow-hidden ring-4 ring-lime-400 rotate-6'>
                    <img src={theirAvatarUrl} draggable={false} className='h-full w-full object-cover' alt={`Avatar of ${userName}`} />
                </div>
            </div>

            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
                className='mt-8 text-3xl font-black leading-tight'>
                Player 2 has <span className='bg-linear-to-r from-green-400 to-lime-400 bg-clip-text text-transparent'>entered the game</span>
            </motion.p>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
                className='mt-3 text-sm text-zinc-400'>
                {userName} is now your friend. Don&apos;t leave them on read.
            </motion.p>

            {/* The buttons don't count as taps of the story */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}
                onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}
                className='mt-10 w-full flex flex-col gap-3 cursor-default'>
                <FlareButton href={`/chat/${roomId}`} isFullWidth>
                    <span className='flex items-center justify-center gap-2'>
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" /></svg>
                        Send message
                    </span>
                </FlareButton>
                <button onClick={onClose}
                    className='w-full h-11 px-5 rounded-full border border-white/10 bg-white/5 text-sm font-medium text-zinc-300 transition hover:text-white hover:bg-white/10'>
                    Keep swiping
                </button>
            </motion.div>
        </>
    )
}
