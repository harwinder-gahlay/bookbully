"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { JoinLink } from "@/components/public/tracked-link";
import { Logo } from "@/components/ui/logo";

const links = [
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#community", label: "Community" },
  { href: "/#about", label: "About" },
];
const linkClass = "inline-flex min-h-11 items-center text-[0.9375rem] underline-offset-8 hover:underline";

export function PublicHeader() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ivory">
      <div className="wrap flex h-18 items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
          {links.map((l) => <Link key={l.href} href={l.href} className={linkClass}>{l.label}</Link>)}
        </nav>
        <div className="hidden items-center gap-6 lg:flex">
          <Link href="/login" className={linkClass}>Member Login</Link>
          <JoinLink placement="header">Join the Rebellion</JoinLink>
        </div>
        <button ref={toggle} type="button" className="-mr-2.5 grid size-11 place-items-center lg:hidden" aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
          {open ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </div>
      <nav id="mobile-menu" aria-label="Main" hidden={!open} className="absolute inset-x-0 top-full border-b border-line bg-ivory shadow-lift lg:hidden">
        <ul className="wrap py-3">
          {[...links, { href: "/login", label: "Member Login" }].map((l) => (
            <li key={l.href} className="border-b border-line">
              <Link href={l.href} className="flex min-h-13 items-center font-serif text-xl" onClick={() => setOpen(false)}>{l.label}</Link>
            </li>
          ))}
          <li className="py-4"><JoinLink placement="header" className="w-full">Join the Rebellion</JoinLink></li>
        </ul>
      </nav>
    </header>
  );
}
