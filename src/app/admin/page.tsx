import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import requireRole from "@/util/requireRole";
import { UserRole } from "@/enums/UserRole";
import getAdminStats from "@/actions/getAdminStats";
import AdminResetSwipesButton from "@/components/AdminResetSwipesButton";

export const metadata: Metadata = {
    title: "Admin - Statrix",
    robots: { index: false, follow: false },
};

export default async function AdminDashboard() {
    // Non admins get a 404, so they don't even know the page exists.
    // This is only an extra layer: every admin action checks the role by itself
    const adminId = await requireRole(UserRole.ADMIN);
    if (!adminId) {
        notFound();
    }

    const response = await getAdminStats();
    const stats = response.stats;

    return (
        <section className="min-h-screen bg-black text-white">
            <div className="mx-auto w-full max-w-6xl px-4 pt-24 pb-16">
                <h1 className="text-2xl font-semibold">Admin dashboard</h1>
                <p className="mt-1 text-sm text-zinc-400">Global numbers of Statrix</p>

                {!stats
                    ? <div className="mt-6 flex h-32 items-center justify-center rounded-2xl border border-dashed border-rose-500/30 text-sm text-rose-400">
                        {response.message}
                    </div>
                    : <>
                        <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-zinc-500">Users</h2>
                        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
                            <StatCard label="Total users" value={stats.totalUsers} color="text-white" glow="" />
                            <StatCard label="New users (last 7 days)" value={stats.newUsersLast7Days} color="text-green-400" glow="bg-green-500/15" />
                            <StatCard label="Active users (last 7 days)" value={stats.activeUsersLast7Days} color="text-blue-400" glow="bg-blue-500/15"
                                hint={`${percentage(stats.activeUsersLast7Days, stats.totalUsers)} of users · with game activity`} />
                            <StatCard label="Active users (last 30 days)" value={stats.activeUsersLast30Days} color="text-blue-400" glow="bg-blue-500/15"
                                hint={`${percentage(stats.activeUsersLast30Days, stats.totalUsers)} of users · with game activity`} />
                        </div>

                        <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-zinc-500">Usage</h2>
                        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
                            <StatCard label="Games tracked" value={stats.totalTrackedGames} color="text-white" glow="" />
                            <StatCard label="Games per user (average)" value={stats.avgGamesPerUser} color="text-white" glow="" />
                            <StatCard label="Steam connected" value={stats.steamUsers} color="text-sky-400" glow="bg-sky-500/15"
                                hint={`${percentage(stats.steamUsers, stats.totalUsers)} of users`} />
                            <StatCard label="Unverified accounts" value={stats.unverifiedUsers} color={stats.unverifiedUsers > 0 ? "text-rose-400" : "text-white"}
                                glow={stats.unverifiedUsers > 0 ? "bg-rose-500/15" : ""}
                                hint={`${percentage(stats.unverifiedUsers, stats.totalUsers)} of users · email not verified`} />
                        </div>
                    </>
                }

                <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-zinc-500">Tools</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <AdminResetSwipesButton />
                </div>
            </div>
        </section>
    );
}

// Part of the total as a rounded percentage, e.g. "12%"
function percentage(part: number, total: number) {
    return total > 0 ? `${Math.round((part / total) * 100)}%` : "0%";
}

function StatCard({ label, value, color, glow, hint }: { label: string, value: number, color: string, glow: string, hint?: string }) {
    return (
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/40 backdrop-blur-lg p-4">
            {glow && <div aria-hidden="true" className={`absolute -right-10 -top-10 h-32 w-32 rounded-full blur-2xl ${glow}`} />}
            <p className="relative text-sm text-zinc-400">{label}</p>
            <p className={`relative mt-2 text-3xl font-bold ${color}`}>{value.toLocaleString("en-US", { maximumFractionDigits: 1 })}</p>
            {hint && <p className="relative mt-1 text-xs text-zinc-500">{hint}</p>}
        </div>
    );
}
