"use client"

import {
  FaDiscord as DiscordIcon,
  FaInstagram as InstagramIcon
} from "react-icons/fa"
import { Command } from "cmdk"
import { DialogTitle } from "@radix-ui/react-dialog"
import { VisuallyHidden } from "@radix-ui/react-visually-hidden"
import { usePathname, useRouter } from "next/navigation"
import { ReactNode, useEffect, useRef, useState } from "react"

import type { SearchEntry } from "@/functions/search"
import { rankLinks, rankSections } from "./ranking"

import "./Terminal.css"

type TerminalLink = {
  title: string
  href: string
  description?: string
  // UNIX time, in seconds
  date?: number
  icon?: ReactNode
  scroll?: boolean
}

const PAGES: TerminalLink[] = [
  { title: "Home", href: "/", scroll: false },
  { title: "Events", href: "/events" },
  { title: "Community", href: "/community" },
  { title: "Docs", href: "/docs" },
  { title: "Feedback", href: "/feedback" }
]

const SOCIALS: TerminalLink[] = [
  { title: "Discord", href: "/discord", icon: <DiscordIcon size={16} /> },
  { title: "Instagram", href: "/instagram", icon: <InstagramIcon size={16} /> }
]

function formatDate(timestamp: number) {
  return new Date(timestamp * 1000)
    .toLocaleString("en-US", {
      timeZone: "America/Los_Angeles",
      month: "short",
      day: "2-digit",
      year: "numeric"
    })
    .replace(",", "")
}

function LinkGroup({
  heading,
  links,
  setOpen
}: {
  heading: string
  links: TerminalLink[]
  setOpen: (open: boolean) => void
}) {
  const router = useRouter()
  return (
    <Command.Group heading={heading}>
      {links.map((link) => {
        // cmdk tracks the selected item by value, so it must be unique
        const value = `${link.href}${link.date ?? ""}`
        return (
          <Command.Item
            key={value}
            value={value}
            onSelect={() => {
              setOpen(false)
              router.push(link.href, { scroll: link.scroll ?? true })
            }}
          >
            {link.icon}
            <span className="terminal-item-title">{link.title}</span>
            {link.date && (
              <span className="terminal-item-meta">
                {formatDate(link.date)}
              </span>
            )}
          </Command.Item>
        )
      })}
    </Command.Group>
  )
}

/**
 * Filtered and ordered here rather than by cmdk: its sorting reorders DOM nodes by hand, and doesn't reliably order items or groups.
 * The static groups stay on top; indexed sections follow, ordered by their weighted best match.
 */
function Results({
  query,
  entries,
  setOpen
}: {
  query: string
  entries: SearchEntry[]
  setOpen: (open: boolean) => void
}) {
  if (query === "")
    return (
      <>
        <LinkGroup heading="Pages" links={PAGES} setOpen={setOpen} />
        <Command.Separator />
        <LinkGroup heading="Socials" links={SOCIALS} setOpen={setOpen} />
      </>
    )

  const pages = rankLinks(
    [...PAGES, ...entries.filter((entry) => entry.section === "Pages")],
    query
  ).map(({ link }) => link)
  const socials = rankLinks(SOCIALS, query).map(({ link }) => link)
  const sections = rankSections(entries, query)

  return (
    <>
      {pages.length > 0 && (
        <LinkGroup heading="Pages" links={pages} setOpen={setOpen} />
      )}
      {socials.length > 0 && (
        <LinkGroup heading="Socials" links={socials} setOpen={setOpen} />
      )}
      {sections.map(({ section, entries }) => (
        <LinkGroup
          key={section}
          heading={section}
          links={entries}
          setOpen={setOpen}
        />
      ))}
    </>
  )
}

function TerminalToggle() {
  return (
    <button
      id="terminal-toggle"
      onClick={() =>
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "/" }))
      }
    >
      <kbd>/</kbd>
    </button>
  )
}

export function Terminal() {
  const pathname = usePathname()
  const [open, setOpenState] = useState(false)
  const [search, setSearch] = useState("")
  const [entries, setEntries] = useState<SearchEntry[] | null>(null)
  const isFetchingEntries = useRef(false)
  const [container, setContainer] = useState<HTMLDivElement | null>(null)
  const [displayToggle, setDisplayToggle] = useState(false)
  const [displayTerminalEdu, setDisplayTerminalEdu] = useState(false)
  const [terminalEduStyle, setTerminalEduStyle] = useState<"subtle" | "full">(
    "full"
  )

  function setOpen(open: boolean) {
    setOpenState(open)
    if (!open) setSearch("")
  }

  // Lazily load the search index the first time the Terminal is opened
  useEffect(() => {
    if (!open || entries !== null || isFetchingEntries.current) return
    isFetchingEntries.current = true
    fetch("/api/search")
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return response.json() as Promise<SearchEntry[]>
      })
      .then(setEntries)
      .catch((error) => console.error("Failed to load search index", error))
      .finally(() => {
        isFetchingEntries.current = false
      })
  }, [open, entries])

  useEffect(() => {
    const hasOpenedTerminal = () => {
      return localStorage.getItem("opened-terminal")
    }

    const showTerminalListener = (e: KeyboardEvent) => {
      if (e.key === "/") {
        e.preventDefault()
        if (!hasOpenedTerminal())
          localStorage.setItem("opened-terminal", "true")
        setOpenState(true)
        setDisplayTerminalEdu(false)
      }
    }

    const resetTerminalEduStyle = () => {
      const opened = hasOpenedTerminal()
      if (opened) setTerminalEduStyle("subtle")
      else setTerminalEduStyle("full")
    }

    // Touch-first devices (phones, tablets) likely have no physical keyboard
    // to hit `/` with, regardless of how wide their viewport is
    const coarsePointerQuery = window.matchMedia("(pointer: coarse)")

    const updateTerminalEduVisibility = () => {
      if (window.innerWidth < 860 || coarsePointerQuery.matches) {
        setDisplayTerminalEdu(false)
        setDisplayToggle(true)
      } else {
        setDisplayToggle(false)
        setDisplayTerminalEdu(true)
        if (hasOpenedTerminal())
          setTimeout(() => setDisplayTerminalEdu(false), 3200)
      }
    }

    resetTerminalEduStyle()
    updateTerminalEduVisibility()
    document.addEventListener("keydown", showTerminalListener)
    window.addEventListener("resize", updateTerminalEduVisibility)
    coarsePointerQuery.addEventListener("change", updateTerminalEduVisibility)
    return () => {
      document.removeEventListener("keydown", showTerminalListener)
      window.removeEventListener("resize", updateTerminalEduVisibility)
      coarsePointerQuery.removeEventListener(
        "change",
        updateTerminalEduVisibility
      )
    }
  }, [terminalEduStyle, pathname])

  return (
    <>
      <div
        id="page-dimmer"
        style={{
          opacity: open ? 0.5 : 0
        }}
      />
      <div ref={setContainer} id="terminal-container">
        {displayTerminalEdu && (
          <div id="terminal-edu" className={terminalEduStyle}>
            <span>&gt;</span>
            <span>
              {terminalEduStyle === "full" && (
                <>
                  Hit <kbd>/</kbd> to pull up the Terminal
                </>
              )}
              {terminalEduStyle === "subtle" && (
                <>
                  <kbd>/</kbd> to navigate
                </>
              )}
            </span>
            <span>&gt;</span>
          </div>
        )}
        {displayToggle && <TerminalToggle />}
        <Command.Dialog
          container={container ?? undefined}
          open={open}
          onOpenChange={setOpen}
          label="Terminal navigation"
          shouldFilter={false}
        >
          <VisuallyHidden>
            <DialogTitle>Terminal navigation</DialogTitle>
          </VisuallyHidden>
          <Command.List>
            <Command.Empty>No results found</Command.Empty>
            <Results
              query={search.trim()}
              entries={entries ?? []}
              setOpen={setOpen}
            />
          </Command.List>
          <div id="terminal-path">~{pathname}</div>
          {!displayToggle && (
            <Command.Input autoFocus value={search} onValueChange={setSearch} />
          )}
        </Command.Dialog>
      </div>
    </>
  )
}
