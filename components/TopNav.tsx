"use client";

import Link from "next/link";
import Image from "next/image";
import { Search, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

const NAV_LINKS = ["Educator", "Student", "Supporter", "About"];

export function TopNav() {
  const router = useRouter();
  const [q, setQ] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = q.trim();
    router.push(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : "/");
  }

  return (
    <header className="sticky top-0 z-30 w-full bg-bri-blue text-white">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="Bill of Rights Institute" className="shrink-0">
          <Image
            src="/bri-logo.svg"
            alt="Bill of Rights Institute"
            width={140}
            height={46}
            priority
            className="h-8 w-auto"
          />
        </Link>

        <nav className="hidden shrink-0 items-center gap-5 text-sm font-semibold xl:flex ml-10">
          {NAV_LINKS.map((label) => (
            <a
              key={label}
              href="#"
              className="text-white/95 transition hover:text-white"
            >
              {label}
            </a>
          ))}
        </nav>

        <form
          onSubmit={submit}
          role="search"
          className="ml-auto hidden h-9 min-w-0 max-w-xs flex-1 items-center rounded-full bg-white pl-3 pr-1 md:flex"
        >
          <Search className="h-4 w-4 shrink-0 text-slate-500" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search resources..."
            className="ml-2 w-full min-w-0 bg-transparent text-sm text-slate-700 placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Search"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-bri-blue text-white"
          >
            <Sparkles className="h-3.5 w-3.5" />
          </button>
        </form>

        <div className="hidden shrink-0 items-center gap-1.5 md:flex">
          <button className="whitespace-nowrap rounded-md bg-bri-cyan px-3 py-1.5 text-xs font-bold text-white hover:bg-bri-cyan/90 lg:text-sm">
            Login or Sign Up
          </button>
          <button className="whitespace-nowrap rounded-md bg-bri-orange px-3 py-1.5 text-xs font-bold text-white hover:bg-bri-orange/90 lg:text-sm">
            Donate
          </button>
          <button className="whitespace-nowrap rounded-md bg-bri-teal px-3 py-1.5 text-xs font-bold text-white hover:bg-bri-teal/90 lg:text-sm">
            Shop
          </button>
        </div>
      </div>
    </header>
  );
}
