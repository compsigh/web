"use client"

import {
  FaDiscord as DiscordIcon,
  FaInstagram as InstagramIcon
} from "react-icons/fa"
import { Command, defaultFilter } from "cmdk"
import { DialogTitle } from "@radix-ui/react-dialog"
import { VisuallyHidden } from "@radix-ui/react-visually-hidden"
import { usePathname, useRouter } from "next/navigation"
import { ReactNode, useEffect, useRef, useState } from "react"

import type { SearchEntry, SearchSection } from "@/functions/search"

import "./Terminal.css"

// Separates an item's searchable title from the suffix that keeps its value unique
const VALUE_DELIMITER = "\u001f"
const SEARCH_SECTIONS: SearchSection[] = ["Docs", "Community", "Events", "More"]

/**
 * Fuzzy-match against an item's title, falling back to a plain substring match against its description, so long descriptions don't fuzzy-match nearly every query.
 */
function filter(value: string, search: string, keywords?: string[]) {
  const [title] = value.split(VALUE_DELIMITER)
  const titleScore = defaultFilter(title, search)
  if (titleScore > 0) return titleScore

  const terms = search.toLowerCase().split(/\s+/).filter(Boolean)
  const description = (keywords ?? []).join(" ").toLowerCase()
  if (terms.length && terms.every((term) => description.includes(term)))
    return 0.01

  return 0
}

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

function Item({
  children,
  value,
  keywords,
  onSelect = () => {},
  disabled = false
}: {
  children: ReactNode
  value?: string
  keywords?: string[]
  onSelect?: (value: string) => void
  disabled?: boolean
}) {
  return (
    <Command.Item
      value={value}
      keywords={keywords}
      onSelect={onSelect}
      disabled={disabled}
    >
      {children}
    </Command.Item>
  )
}

function SearchResults({
  entries,
  setOpen
}: {
  entries: SearchEntry[]
  setOpen: (open: boolean) => void
}) {
  const router = useRouter()
  return SEARCH_SECTIONS.map((section) => {
    const sectionEntries = entries.filter((entry) => entry.section === section)
    if (sectionEntries.length === 0) return null
    return (
      <Command.Group key={section} heading={section}>
        {sectionEntries.map((entry) => (
          <Item
            key={`${entry.href}${entry.date}`}
            value={`${entry.title}${VALUE_DELIMITER}${entry.href}${entry.date}`}
            keywords={[entry.description]}
            onSelect={() => {
              setOpen(false)
              router.push(entry.href)
            }}
          >
            <span className="terminal-item-title">{entry.title}</span>
            {entry.date && (
              <span className="terminal-item-meta">
                {formatDate(entry.date)}
              </span>
            )}
          </Item>
        ))}
      </Command.Group>
    )
  })
}

function Items({ setOpen }: { setOpen: (open: boolean) => void }) {
  const router = useRouter()
  return (
    <>
      <Command.Group heading="Pages">
        <Item
          onSelect={() => {
            setOpen(false)
            router.push("/", { scroll: false })
          }}
        >
          Home
        </Item>
        <Item
          onSelect={() => {
            setOpen(false)
            router.push("/events")
          }}
        >
          Events
        </Item>
        <Item
          onSelect={() => {
            setOpen(false)
            router.push("/community")
          }}
        >
          Community
        </Item>
        <Item
          onSelect={() => {
            setOpen(false)
            router.push("/docs")
          }}
        >
          Docs
        </Item>
      </Command.Group>

      <Command.Separator />

      <Command.Group heading="Socials">
        <Item
          onSelect={() => {
            setOpen(false)
            router.push("/discord")
          }}
        >
          <DiscordIcon size={16} />
          Discord
        </Item>
        <Item
          onSelect={() => {
            setOpen(false)
            router.push("/instagram")
          }}
        >
          <InstagramIcon size={16} />
          Instagram
        </Item>
      </Command.Group>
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
          filter={filter}
        >
          <VisuallyHidden>
            <DialogTitle>Terminal navigation</DialogTitle>
          </VisuallyHidden>
          <Command.List>
            <Command.Empty>No results found</Command.Empty>
            <Items setOpen={setOpen} />
            {search.trim() !== "" && entries && (
              <SearchResults entries={entries} setOpen={setOpen} />
            )}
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
