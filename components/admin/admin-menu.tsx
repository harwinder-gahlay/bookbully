"use client";

import { Menu, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Logo } from "@/components/ui/logo";
import { NavLinks, type NavItem } from "@/components/ui/nav-links";
import { SignOutButton } from "@/components/ui/sign-out-button";

/** The founder portal has more destinations than a tab bar can hold, so small screens get a menu. */
export function AdminMenu({ items, footer }: { items: NavItem[]; footer: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ivory lg:hidden" onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
      <div className="flex h-15 items-center justify-between px-5 sm:px-8">
        <Logo href="/admin" />
        <button type="button" className="-mr-2.5 grid size-11 place-items-center" aria-expanded={open} aria-controls="admin-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
          {open ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </div>
      <div id="admin-menu" hidden={!open} className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-line bg-ivory px-8 pb-5 pt-3 shadow-lift">
        <NavLinks items={items} label="Main" onNavigate={() => setOpen(false)} />
        <div className="mt-3 flex items-center justify-between border-t border-line pt-3">{footer}<SignOutButton /></div>
      </div>
    </header>
  );
}
