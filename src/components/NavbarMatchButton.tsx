"use client"
import React from "react";
import { usePathname } from "next/navigation";
import { isActiveLink } from "./navbarItems";
import FlareButton from "./landing/FlareButton";

// Match button of the navbar, with the flare style of the landing to stand out.
// Used in the desktop links and in the mobile bar, next to Log game
export default function NavbarMatchButton() {
    const pathname = usePathname()

    return (
        <FlareButton href="/match" size="sm" isActive={isActiveLink(pathname, "/match")}>
            Match
        </FlareButton>
    )
}
