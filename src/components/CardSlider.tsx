"use client"
import React, { useState } from "react"
import { Swiper, SwiperSlide } from "swiper/react"
import { FreeMode, Mousewheel } from "swiper/modules"
import type { Swiper as SwiperType } from "swiper"
import "swiper/css"
import "swiper/css/free-mode"

type Props = {
    children: React.ReactNode
    slideClassName?: string // Width of each card, e.g. "w-56! sm:w-60!"
    showNavigation?: boolean // Shows the previous and next buttons on the sides
}

// Horizontal slider for cards: drag with the mouse on desktop, swipe on mobile.
// The cards are rendered by the server and passed as children, each child becomes a slide.
export default function CardSlider({ children, slideClassName = "w-56! sm:w-60!", showNavigation = false }: Props) {
    const [swiper, setSwiper] = useState<SwiperType>()
    // Used to hide the buttons when there is nothing more to that side
    const [isBeginning, setIsBeginning] = useState<boolean>(true)
    const [isEnd, setIsEnd] = useState<boolean>(false)

    function updateEdges(s: SwiperType) {
        setIsBeginning(s.isBeginning)
        setIsEnd(s.isEnd)
    }

    // Each click moves 3 cards
    function slide(direction: number) {
        if (!swiper) return
        swiper.slideTo(Math.max(0, swiper.activeIndex + direction * 3))
    }

    return (
        <div className="relative">
            <Swiper
                modules={[FreeMode, Mousewheel]}
                slidesPerView="auto"
                spaceBetween={16}
                slidesOffsetBefore={16}
                slidesOffsetAfter={16}
                freeMode
                mousewheel={{ forceToAxis: true }}
                grabCursor
                onSwiper={(s) => { setSwiper(s); updateEdges(s) }}
                onProgress={updateEdges}
                onResize={updateEdges}
                className="-mx-4! -my-3! py-3!">
                {!isEnd && <div className="hidden sm:block absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-void to-transparent z-10 pointer-events-none" />}
                {React.Children.map(children, (child) => (
                    <SwiperSlide className={slideClassName}>{child}</SwiperSlide>
                ))}
            </Swiper>

            {showNavigation && !isBeginning &&
                <button onClick={() => slide(-1)} aria-label="Previous"
                    className="hidden sm:flex absolute z-20 left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 items-center justify-center w-10 h-10 rounded-full bg-zinc-900/90 border border-white/15 text-white shadow-xl backdrop-blur transition hover:bg-zinc-800 hover:border-green-500/60">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
                </button>}
            {showNavigation && !isEnd &&
                <button onClick={() => slide(1)} aria-label="Next"
                    className="hidden sm:flex absolute z-20 right-0 top-1/2 translate-x-1/2 -translate-y-1/2 items-center justify-center w-10 h-10 rounded-full bg-zinc-900/90 border border-white/15 text-white shadow-xl backdrop-blur transition hover:bg-zinc-800 hover:border-green-500/60">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                </button>}
        </div>
    )
}
