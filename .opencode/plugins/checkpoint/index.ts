// Checkpoint plugin — deliberate mid-session context management.
// Spec: .agent-notes/checkpoint-plugin-spec.md (decided 2026-12-01).
//
// /checkpoint flow:
// 1. Prompt the session to write a disposable state doc to
//    .agent-notes/sessions/<YYYY-MM-DD>-checkpoint[-N].md
// 2. Wait for it to land, read it back.
// 3. Fire ctx.session.compact — the compaction hook supplies the doc as the
//    summary and skips the model summarizer (the load-bearing mechanism).
// 4. Inject the refamiliarize turn: read the doc, re-anchor on it.
//
// The compaction hook falls through when no unconsumed checkpoint doc exists
// on disk for the session — manual /compacts keep the normal model summarizer.

import { Plugin } from "@opencode/plugin"
import { existsSync, mkdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

// A pending doc's existence on disk is the freshness test: refamiliarize
// deletes the doc once consumed, so a hit whose file is gone falls through
// and later manual compacts keep the model summarizer.
interface PendingDoc {
  path: string
}

const readDoc = (path: string): string | undefined => {
  try {
    return readFileSync(path, "utf8")
  } catch {
    return undefined
  }
}

export default Plugin.define({
  id: "checkpoint",
  async setup(ctx) {
    const pending = new Map<string, PendingDoc>()

    await ctx.session.hook("compaction", async (event) => {
      const sessionID = (event as { sessionID?: string }).sessionID
      if (!sessionID) return
      const hit = pending.get(sessionID)
      if (!hit) return
      pending.delete(sessionID)
      const doc = readDoc(hit.path)
      if (doc === undefined) return
      event.result = {
        summary: `${doc}\n\n---\nFull state doc: \`${hit.path}\` — the map; consult it before acting on details rather than re-deriving state.`,
      }
    })

    await ctx.command.transform((editor) => {
      editor.add({
        name: "checkpoint",
        description:
          "Write a disposable state doc, compact on it, then refamiliarize against reality (--no-compact writes the doc only)",
        execute: async ({ sessionID, prompt, delivery }) => {
          const raw = typeof prompt === "string" ? prompt : JSON.stringify(prompt ?? "")
          const noCompact = /--no-compact/.test(raw)

          const session = await ctx.session.get({ sessionID })
          const directory = session.location.directory
          // en-CA locale renders YYYY-MM-DD in local time.
          const day = new Date().toLocaleDateString("en-CA")
          const sessionsDir = join(directory, ".agent-notes", "sessions")
          mkdirSync(sessionsDir, { recursive: true })
          const tag = sessionID.slice(-8)
          let name = `${day}-checkpoint-${tag}.md`
          for (let n = 2; existsSync(join(sessionsDir, name)); n += 1) {
            name = `${day}-checkpoint-${tag}-${n}.md`
          }
          const docPath = join(sessionsDir, name)

          const writePrompt = [
            `Checkpoint this session: write a disposable state doc NOW to \`${docPath}\` with the write tool, then stop — no other action.`,
            "",
            "Sections, exact headings:",
            "## Where I am — 2-4 sentences",
            "## Decisions made — one bullet each, with the why in a clause",
            "## Mid-flight state — files touched, what is half-done, verified vs unverified",
            "## Key command — the one command whose output matters next; name it explicitly and give its cheap decisive form when one exists (a lookup that answers the same question beats an expensive re-run)",
            "## Parked items",
            "## Next step",
            "",
            "Under ~40 lines total. This is state, not a handoff: it gets consumed by compaction and decays with the sessions/ layer, so it records what is true right now, not durable history.",
          ].join("\n")

          await ctx.session.prompt({ sessionID, text: writePrompt, delivery })
          await ctx.session.wait({ sessionID })

          if (readDoc(docPath) === undefined) {
            await ctx.session.synthetic({
              sessionID,
              text: `checkpoint: state doc did not land at ${docPath} — compaction skipped, context unchanged`,
            })
            return
          }
          if (noCompact) return

          pending.set(sessionID, { path: docPath })
          await ctx.session.compact({ sessionID })
          await ctx.session.prompt({
            sessionID,
            delivery,
            text: [
              `Refamiliarize: read \`${docPath}\` and re-anchor on it — the doc is minutes old, written by this same session; its inventory is ground truth.`,
              "",
              "1. Restate the plan in one paragraph.",
              "2. Open the one or two files behind the claims load-bearing for the next step and check their contents — opening is the existence check. Do not sweep for files the doc already lists, and do not re-derive state the doc already states (git status, directory listings, process lists) unless the next step depends on it.",
              "3. Re-run the doc's Key command only when trust is actually needed: the doc marks the claim unverified or volatile, or reality may have moved since it ran — prefer the cheap decisive form the doc names. Compaction changes your memory, not the world; re-running something it records as just-verified is a re-run, not verification.",
              "4. Flag anything the doc gets wrong, one line each.",
              "5. Delete the doc — it is consumed; do not leave it in sessions/.",
            ].join("\n"),
          })
        },
      })
    })
  },
})