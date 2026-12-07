"use client"
import React, { useState } from "react"
import { FriendshipStatus } from "@/enums/FriendshipStatus"
import { insertUserFriendship } from "@/actions/insertUserFriendship"
import updateUserFriendship from "@/actions/updateUserFriendship"

type Props = {
    userId: string                  // Owner of the profile
    userName: string
    initialStatus: FriendshipStatus // Friendship between the session user and the owner of the profile
    isRequester: boolean            // The session user sent the request
}

/**
 * Friendship button of the profile of another user: send a request, accept theirs, or the current status.
 * Does the same as the Add friend modal of the Friends page.
 */
export default function FriendRequestButton({ userId, userName, initialStatus, isRequester }: Props) {
    const [status, setStatus] = useState<FriendshipStatus>(initialStatus)
    const [sentByMe, setSentByMe] = useState<boolean>(isRequester)
    const [isLoading, setIsLoading] = useState<boolean>(false)
    const [error, setError] = useState<string | null>(null)

    async function sendRequest() {
        setIsLoading(true)
        setError(null)
        const response = await insertUserFriendship(userId, userName)
        if (response.success) {
            setStatus(FriendshipStatus.PENDING)
            setSentByMe(true)
        } else {
            setError(response.message)
        }
        setIsLoading(false)
    }

    async function acceptRequest() {
        setIsLoading(true)
        setError(null)
        const response = await updateUserFriendship(userId, undefined, FriendshipStatus.ACCEPTED)
        if (response.success) {
            setStatus(FriendshipStatus.ACCEPTED)
        } else {
            setError("Error accepting the request.")
        }
        setIsLoading(false)
    }

    // Blocked users don't see any button
    if (status === FriendshipStatus.BLOCKED) return null

    return (
        <div className="mt-3 flex w-full flex-col gap-1 text-sm whitespace-nowrap">
            {status === FriendshipStatus.ACCEPTED &&
                <span className="flex items-center justify-center gap-1.5 rounded-lg border border-green-500/30 bg-green-500/10 px-3 py-1 font-medium text-green-400">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                    Friends
                </span>}

            {status === FriendshipStatus.PENDING && sentByMe &&
                <span className="flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1 font-medium text-zinc-300">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
                    Request sent
                </span>}

            {status === FriendshipStatus.PENDING && !sentByMe &&
                <button onClick={acceptRequest} disabled={isLoading}
                    className="flex items-center justify-center gap-1.5 rounded-lg bg-linear-to-r from-green-500 to-lime-500 px-3 py-1 font-medium transition duration-300 hover:from-green-500 hover:to-lime-600 disabled:opacity-60">
                    {isLoading ? "Accepting..." : "Accept request"}
                </button>}

            {(status === FriendshipStatus.NONE || status === FriendshipStatus.REJECTED) &&
                <button onClick={sendRequest} disabled={isLoading}
                    className="flex items-center justify-center gap-1.5 rounded-lg bg-linear-to-r from-green-500 to-lime-500 px-3 py-1 font-medium transition duration-300 hover:from-green-500 hover:to-lime-600 disabled:opacity-60">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M19 8v6" /><path d="M22 11h-6" /></svg>
                    {isLoading ? "Sending..." : "Send request"}
                </button>}

            {error && <p className="whitespace-normal text-center text-xs text-rose-400">{error}</p>}
        </div>
    )
}
