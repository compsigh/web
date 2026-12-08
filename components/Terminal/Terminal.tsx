"use client"

import {
  FaDiscord as DiscordIcon,
  FaInstagram as InstagramIcon
} from "react-icons/fa"
import { Command } from "cmdk"
import { DialogTitle } from "@radix-ui/react-dialog"
import { VisuallyHidden } from "@radix-ui/react-visually-hidden"
import { usePathname, useRouter } from "next/navigation"
import { ReactNode, useEffect, useState } from "react"

import "./Terminal.css"

function Item({
  children,
  onSelect = () => {},
  disabled = false
}: {
  children: ReactNode
  onSelect?: (value: string) => void
  disabled?: boolean
}) {
  return (
    <Command.Item onSelect={onSelect} disabled={disabled}>
      {children}
    </Command.Item>
  )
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
  const [open, setOpen] = useState(false)
  const [container, setContainer] = useState<HTMLDivElement | null>(null)
  const [displayToggle, setDisplayToggle] = useState(false)
  const [displayTerminalEdu, setDisplayTerminalEdu] = useState(false)
  const [terminalEduStyle, setTerminalEduStyle] = useState<"subtle" | "full">(
    "full"
  )

  useEffect(() => {
    const hasOpenedTerminal = () => {
      return localStorage.getItem("opened-terminal")
    }

    const showTerminalListener = (e: KeyboardEvent) => {
      if (e.key === "/") {
        e.preventDefault()
        if (!hasOpenedTerminal())
          localStorage.setItem("opened-terminal", "true")
        setOpen(true)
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
        >
          <VisuallyHidden>
            <DialogTitle>Terminal navigation</DialogTitle>
          </VisuallyHidden>
          <Command.List>
            <Command.Empty>No results found</Command.Empty>
            <Items setOpen={setOpen} />
          </Command.List>
          <div id="terminal-path">~{pathname}</div>
          {!displayToggle && <Command.Input autoFocus />}
        </Command.Dialog>
      </div>
    </>
  )
}
