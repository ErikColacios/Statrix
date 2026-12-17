import React from 'react'
import getSessionUser from '@/actions/getSessionUser'
import { Metadata } from 'next'
import { redirect } from 'next/navigation'

export const metadata: Metadata = {
    title: 'Reviews - Statrix',
    description: 'The latest reviews of the community',
}

export default async function ReviewsLayout({ children }: { children: React.ReactNode }) {
    const session: any = await getSessionUser()

    if (!session) {
        return redirect('/login')
    }

    if (session?.user.isNewUser) {
        redirect('/newUser')
    }

    return (
        <section className="flex md:px-12 text-snow min-h-screen bg-void">
            {children}
        </section>
    )
}