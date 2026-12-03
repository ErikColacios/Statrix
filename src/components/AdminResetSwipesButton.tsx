"use client"
import React, { useState } from "react"
import deleteUserSwipesAdmin from "@/actions/deleteUserSwipesAdmin"

/**
 * Admin tool: deletes the Match swipes of the admin. The first click asks for confirmation.
 */
export default function AdminResetSwipesButton() {
    const [isConfirming, setIsConfirming] = useState<boolean>(false)
    const [isLoading, setIsLoading] = useState<boolean>(false)
    const [result, setResult] = useState<{ success: boolean, message: string } | null>(null)

    async function handleReset() {
        setIsLoading(true)
        const response = await deleteUserSwipesAdmin()
        setResult(response)
        setIsLoading(false)
        setIsConfirming(false)
    }

    return (
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/40 backdrop-blur-lg p-4 flex flex-col">
            <p className="text-sm font-semibold">Reset my Match swipes</p>
            <p className="mt-1 text-xs text-zinc-500">
                Deletes the swipes you made and received, so the Match page shows those users again. Matches already made are kept.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
                {!isConfirming
                    ? <button onClick={() => { setIsConfirming(true); setResult(null) }}
                        className="h-9 px-4 rounded-xl border border-white/10 bg-white/5 text-sm font-medium text-zinc-300 transition hover:text-white hover:bg-white/10">
                        Reset swipes
                    </button>
                    : <>
                        <button onClick={handleReset} disabled={isLoading}
                            className="h-9 px-4 rounded-xl border border-rose-500/40 bg-rose-500/15 text-sm font-medium text-rose-300 transition hover:bg-rose-500/25 disabled:opacity-50">
                            {isLoading ? "Deleting..." : "Yes, delete them"}
                        </button>
                        <button onClick={() => setIsConfirming(false)} disabled={isLoading}
                            className="h-9 px-4 rounded-xl text-sm font-medium text-zinc-400 transition hover:text-white hover:bg-white/5 disabled:opacity-50">
                            Cancel
                        </button>
                    </>
                }
            </div>

            {result &&
                <p className={`mt-3 text-xs ${result.success ? "text-green-400" : "text-rose-400"}`}>{result.message}</p>}
        </div>
    )
}
