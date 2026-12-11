# TsAI: Machine Troubleshooting Assistant, Project Plan

## Goal

An AI assistant that helps technicians troubleshoot machines on the floor. It answers from the
company's own manuals, electrical schematics, PLC programs and repair history, and shows the exact
page or drawing it used. The first version is a **pilot on 2 to 5 machines**, built as a working
demo to pitch to management and IT before a company-wide rollout.

## Requirements (from the kickoff Q&A)

| Topic | Decision |
|---|---|
| Platform | Web app, installable on iPad from Safari ("Add to Home Screen"), so it runs full-screen like a native app (a PWA). |
| Hosting | Cloud. Technicians have reliable internet at the machines. |
| Users | Whole company eventually, possibly several sites. |
| Roles | Admin (manages accounts), lead (manages machines, labels and, from Phase 2, documents) and technician (finds machines; chats, adds photos and logs repairs once those phases land). |
| Login | Undecided (IT to confirm). Built now: email and password, accounts created by admins. Microsoft 365 or Google single sign-on can be added later. |
| Machine selection | Scan a QR label on the machine, or search by site, line, model or asset number. |
| Scale | Large fleet (100+ machines, thousands of documents). The pilot covers 2 to 5 machines. |
| Languages | Mixed. Manuals in several languages; each technician gets answers in their preferred language. |
| Builder | Claude writes the code; the project owner tests and deploys with step-by-step instructions. |

### Document types

- Text-based PDF manuals
- Scanned PDFs and photos of paper manuals
- Electrical schematics (PDF or image)
- CAD drawings (DWG/DXF)
- PLC programs: Allen-Bradley, Siemens, others
- Spreadsheets and Word files (fault code lists, parts lists, I/O lists, procedures)

### Features

1. **Chat with citations.** Answers grounded in the documents, with a link to the exact page or
   schematic sheet; tapping it opens the page, zoomable.
2. **Photo diagnosis.** Technician photographs an HMI fault screen, a component or a panel with the
   iPad camera, and the AI uses it.
3. **Guided steps.** The AI walks through one check at a time ("measure 24 V at X3:4, what do you
   read?") and adapts to each answer.
4. **Repair history.** At the end of a session the AI drafts a repair log entry (symptom, cause,
   fix); the technician confirms it, and past fixes on the same machine or model feed future answers.

## Proposed architecture

| Piece | Choice | Why |
|---|---|---|
| App | Next.js (TypeScript), installable PWA | One codebase for iPad, phone and PC; camera access for photos and QR scans. |
| Database | Neon Postgres, added from Vercel's Storage tab (pgvector for search in Phase 3) | One bill and one dashboard with the app; does both keyword and vector search. Plain Postgres, so it can move to the company's cloud later. |
| Sign-in and roles | Built into the app (Better Auth) | No extra service. Email and password now; Microsoft 365 or Google sign-on can be added when IT decides. |
| File storage | Chosen in Phase 2 (Vercel Blob or S3-compatible storage) | Holds uploaded documents and page images, never the Git repository. |
| Hosting | Vercel, plus a background worker for document processing | Simple deploys; large PDFs are processed in the background, not during a web request. |
| AI | Claude Opus (Anthropic API), the latest version when Phase 3 is built | Reads PDFs and images natively, so it can read schematics and photos; built-in citations give page numbers; handles many languages. |
| Search embeddings | Voyage AI multilingual embeddings | Anthropic has no embeddings model of its own; Voyage is the one it recommends. |

### How documents are processed (ingestion)

Done once per document, in the background, when an admin uploads it:

1. Split each document into pages; save a high-resolution image of every page.
2. Get the text: direct extraction for text PDFs, Claude's vision for scans and photos.
3. **Schematic pages:** Claude writes a structured description of each sheet: components and tags
   (K12, F3, M1), wire numbers, terminal numbers, voltages, and cross-references to other sheets.
   This makes drawings searchable by tag, which plain text extraction cannot do.
4. **PLC programs:** parse exported programs (Allen-Bradley `.L5X`; Siemens TIA Openness XML or
   source exports) into tags, I/O, alarms/messages and rung logic, so the AI can trace interlocks
   ("why won't M1 start?").
5. **Spreadsheets and Word:** parse rows and sections, keeping fault codes as exact, searchable text.
6. Index everything for **hybrid search**: exact keyword search (fault codes, tag and wire numbers
   must match exactly) plus multilingual meaning-based search.

Bulk processing runs through the Message Batches API at half price.

### How a question is answered

1. The technician picks the machine (QR scan or search) and describes the problem, optionally with a photo.
2. The app searches only that machine's documents (and its model's shared manuals and repair history).
3. The best-matching **original pages** (images, not only extracted text) go to Claude with
   citations turned on, so it reads the real drawing.
4. Claude answers in the technician's language, cites each page it used, and in guided mode asks
   for one measurement or observation at a time.

### Safety and trust rules (built into the AI's instructions)

- Always remind about lockout/tagout, arc-flash PPE and qualified-person requirements before
  electrical checks on energized equipment.
- Answer only from the documents and repair history; when the documents do not cover something,
  say so instead of guessing.
- Every technical claim carries a citation the technician can open and check.

## Data model (first draft)

- **Site** → **Machine** (asset number, line/area, serial, permanent QR label code). Line is a
  free-text field on the machine for now.
- **Machine model**: documents shared by every unit of that model
- **Document** (attached to a model or to a single machine) → **Page** (image, text, schematic
  description, language) → search chunks
- **User** (role: admin, lead or technician; preferred language)
- **Conversation** (machine, messages, photos)
- **Repair log** (machine, symptom, cause, fix, parts, technician, date, verified by)

## Build phases

1. **Foundation. Built.** App skeleton, iPad install, sign-in, admin/lead/technician roles,
   sites/models/machines, QR scanning and printable QR labels. See the README for deploy steps.
2. **Document library.** Admin upload, background processing, page viewer.
3. **Chat with citations.** Search plus Claude answers, citations open the page.
4. **Photos and guided steps.**
5. **Repair history.** AI-drafted log entries, searchable history per machine.
6. **Accuracy test.** Run real past faults with known fixes through the tool and score the answers
   (this becomes the evidence for the pitch).
7. **Pitch demo.** Polish, rough cost numbers, and a short security/data summary for IT.

## Rough costs for the pilot (estimates, to be measured)

- Hosting: free tiers to about $50/month.
- One-time document processing: about 1 to 2 cents per page with batch pricing, so a few thousand
  pages is roughly $50 to $150.
- Questions: roughly 10 to 30 cents per question, depending on how many pages each answer reads.
- Cheaper models (Claude Sonnet or Haiku) could handle bulk processing if cost matters more than
  top accuracy there; that is the owner's call once real numbers are in.

## What the project owner needs to gather

1. Pick the 2 to 5 pilot machines.
2. Their documents: manuals, schematics, fault code lists. Export CAD drawings to PDF. Export PLC
   programs: Allen-Bradley as `.L5X` from Studio 5000 (the native `.ACD` cannot be read); Siemens
   as TIA Portal XML/source exports or a PDF printout; other brands as a PDF printout.
3. **5 to 10 real past breakdowns per pilot machine with the known fix.** These are the accuracy test.
4. Check informally with IT whether company policy allows company or OEM documents to be uploaded
   to cloud services (Vercel, Neon, Anthropic, Voyage) for a pilot.
5. Accounts: Vercel now (the Neon database is added from inside Vercel); Anthropic Console and
   Voyage AI when we reach Phase 2/3.

Documents are never committed to this Git repository; they live only in the app's file storage.
