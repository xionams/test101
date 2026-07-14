# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A local-first, single-page web app that parses a WhatsApp chat export ZIP (chat
transcript + media) entirely in the browser and renders it as a WhatsApp-style chat
timeline. Nothing is uploaded anywhere — ZIP extraction and media decompression
happen client-side in a Web Worker. The app lives in `app/`; the repo root only holds
this file and `.gitignore`.

`samples/` (gitignored) holds a real WhatsApp export used for manual/local
verification during development. It is never committed — do not add real chat
exports, or fixtures containing real personal data (names, GPS coordinates, message
content), to the tracked source tree. `src/parser/fixtures/` contains only
synthetic Hebrew data that reproduces real structural edge cases without exposing
anyone's actual data.

## Commands

All commands run from `app/`:

```bash
pnpm install        # install deps (pnpm is used; a pnpm-lock.yaml is committed)
pnpm dev             # start Vite dev server
pnpm build           # tsc -b && vite build (typecheck must pass for build to succeed)
pnpm lint            # oxlint
npx vitest run       # run the full test suite once (no `test` script is defined in package.json)
npx vitest run src/parser/tokenizer.test.ts   # run a single test file
npx vitest run -t "name of test"              # run tests matching a name
npx tsc --noEmit -p tsconfig.app.json         # typecheck only, no build
```

There is no browser/e2e test suite committed. UI changes were manually verified
during development by running the dev server and driving it with Playwright
(`chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'] })`
in this sandbox) against a real export — there's no npm script for this, it was
done ad hoc.

## Architecture

### Parsing pipeline (`src/parser/`)

Pure TypeScript, no DOM/React dependency, fully unit-testable. Flow:

1. **`normalize.ts`** — strips WhatsApp's bidi control characters (U+200E/U+200F,
   embedding/isolate controls) and normalizes CRLF, up front, before any pattern
   matching. Real exports sprinkle these characters around timestamps and RTL
   content; stripping them first avoids a whole class of regex edge cases.
2. **`tokenizer.ts`** — splits the chat text into logical messages. Supports both
   iOS bracket headers (`[D.M.YYYY, H:MM:SS] Sender: text`) and Android dash headers
   (`D/M/YYYY, H:MM - Sender: text`, no seconds, optional AM/PM). Lines with no
   header are continuation lines and get joined into the previous message
   (multiline messages). System messages on Android can have no sender prefix at
   all (empty string sender).
3. **`dateParser.ts`** — WhatsApp gives no locale marker for day-first vs
   month-first dates. `inferDateFieldOrder` scans every date in the file for
   unambiguous evidence (a field > 12) and picks one consistent order (DMY/MDY/YMD)
   for the whole file; defaults to day-first if never disambiguated. Don't try to
   infer per-message — WhatsApp exports are consistent within a single file.
4. **`classify.ts`** — turns each raw logical message into a typed `Message`
   (`text | media | system | call | location`), in priority order: attachment tag →
   location URL → call phrase → system phrase → fallback to text. `attachment.ts`
   detects the `<label: filename>` shape generically (the label word itself is
   localized — e.g. Hebrew "מצורף" — so don't match on the English word "attached")
   and also handles older Android's `filename (file attached)` suffix form.
   `systemDictionary.ts` holds the locale phrase dictionary for
   encryption-notice/security-code-change/group-event/call/location detection;
   it's intentionally small and extensible — unmatched locales just fall back to
   plain text rather than breaking.
5. **`mediaExt.ts`** — single source of truth for file-extension → MediaKind/MIME
   mapping, shared by the classifier and the zip layer.
6. **`parseChat.ts`** — the entry point that ties tokenize + classify together and
   derives the participant list.

Media resolution is injected via a `MediaResolver` interface (`classify.ts`), not
hardcoded — the zip layer supplies the real implementation so the parser itself has
zero knowledge of ZIPs and stays cheap to test.

### Zip layer (`src/zip/`)

- **`zipCore.ts`** — pure functions (`listEntries`, `readEntry`, `pickChatEntryName`)
  wrapping `fflate`. `listEntries` gets a full file listing with real uncompressed
  sizes *without* inflating anything, by passing a filter that always returns
  `false` (fflate still walks the central directory and calls the filter per entry
  before skipping inflation — this is the cheap-listing trick, don't "optimize" it
  away). `pickChatEntryName` prefers exact `_chat.txt` (iOS), then falls back to
  chat-named or largest `.txt` file for other export tools.
- **`src/workers/zipWorker.ts`** — thin message-passing glue around `zipCore.ts`,
  running off the main thread. Holds the whole zip's bytes in worker memory but only
  ever inflates one entry at a time, on demand — this is what keeps memory bounded
  on exports with hundreds of media files.
- **`client.ts`** (`ZipSession`) — main-thread wrapper that owns the worker,
  correlates request/response by id (so concurrent `getMediaBytes` calls from
  scrolling don't collide), and transfers ArrayBuffers rather than copying them.
- **`mediaIndex.ts`** — builds the `MediaResolver` the parser needs, matching
  filenames referenced in chat text against zip entries (exact → case-insensitive →
  basename fallback, for exports that nest media under a folder).

### State and UI (`src/store/`, `src/ui/`)

- **`chatStore.ts`** (Zustand) — owns the single `ZipSession`, the parsed `ParsedChat`,
  and a bounded LRU-ish cache of media object URLs (`MAX_CACHED_MEDIA_URLS`, currently
  200) with eviction + `URL.revokeObjectURL` cleanup. This is what keeps a long
  chat's memory footprint bounded during scrolling.
- **`buildRows.ts`** — flattens `Message[]` into a single render list of date
  separators + messages for the virtualized list, and marks consecutive
  same-sender messages (`groupedWithPrevious`) so the UI can collapse repeated
  sender labels. Message order in the file is preserved as-is for display — it is
  *not* re-sorted by parsed timestamp, because real exports have occasional
  few-second-out-of-order entries (e.g. security-code-change notices) that are a
  legitimate quirk of WhatsApp's own export, not a parsing bug.
- **`ChatWindow.tsx`** — `react-window` v2's `List` + `useDynamicRowHeight` for
  variable-height rows (media vs text vs date separators). Sender labels on bubbles
  are only shown when `chat.participants.length > 2` (group chat) — 1:1 chats rely
  on left/right alignment only, matching real WhatsApp.
- **`useMediaUrl.ts`** — lazily requests a media blob URL through the store the
  first time a media bubble mounts; virtualization means mount == "scrolled into
  view", so this is the actual lazy-loading mechanism, no IntersectionObserver
  needed.
- There's no way to know which export participant is "you" — WhatsApp doesn't
  encode that. `ChatHeader.tsx` defaults to the first participant and exposes a
  `<select>` to switch, rather than a blocking onboarding screen.

## Known constraints worth preserving

- Everything must stay client-side — no backend, no upload endpoint. This is the
  whole point of the app (private chat data).
- The system/call/location phrase dictionaries only cover English + Hebrew
  (verified against a real export). Extend `systemDictionary.ts` rather than adding
  ad hoc keyword checks elsewhere if you add another locale.
