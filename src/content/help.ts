// In-app help content. Written for a first-time user ("novice") learning HOW to
// use the tool — plain language, one worked example per step, and an illustrative
// mockup. Kept as data (like the vehicle library) so it's easy to edit without
// touching the UI. One section per id: 'app' (overview) + 'step0'..'step6'.
//
// `figure.mock` names an illustration drawn by HelpMock.tsx. These are simple
// on-brand mockups today; a real screenshot can replace each one later by adding
// `figure.shot` (an image path) — HelpMock prefers the screenshot when present.

import { stepNumber, visibleSteps } from '@/src/lib/features'

export type MockId =
  | 'app-flow' | 'entry' | 'form' | 'matrix' | 'engine'

export interface HelpFigure {
  /** Illustrative mockup id (swap for a real screenshot via `shot` later). */
  mock: MockId
  /** Optional real screenshot path; when set, HelpMock shows it instead of the mock. */
  shot?: string
  caption: string
}

export interface HelpExample {
  title: string
  /** Each line is a step in the worked example ("plain English → result"). */
  lines: string[]
}

export interface HelpSection {
  id: 'app' | 'step0' | 'step1' | 'step2' | 'step3' | 'step5' | 'step6'
  /** Small label above the title, e.g. "Step 01". */
  eyebrow?: string
  title: string
  summary: string
  howTo: string[]
  example?: HelpExample
  figure?: HelpFigure
  tips?: string[]
}

// The overview's step list, numbered by the visible workflow.
const OVERVIEW_STEPS: [number, string, string][] = [
  [0, 'Start', 'choose how to begin — check compatibility, import an intake form, or size a fleet. Every route ends in the same ROM deck.'],
  [1, 'Intake', 'optional — the compatibility check: what you move, how, the site, the schedule, and throughput. Skip it and come back any time.'],
  [2, 'Vehicles', 'browse and compare TAL’s vehicles. Once Intake has answers, each one shows whether it fits (traffic lights). You don’t pick a vehicle here.'],
  [3, 'Fleet Engine', 'lay out each material flow and assign a vehicle; the tool sizes the fleet live.'],
  [5, 'ROM Pricing', 'the investment summary: hardware, software, professional services and options.'],
  [6, 'Presentation', 'review each slide the customer will see, set the return-on-investment inputs, then download the presentation, a PDF, the workbook or the project file.'],
]

/** ? → Common questions. */
export const QUESTIONS: { q: string; a: string }[] = [
  { q: 'Do I have to answer everything?', a: 'No. Fill in what you know and come back later. Only the price waits: ROM Pricing tells you which answers it still needs.' },
  { q: 'Where is my project saved?', a: 'In this browser, as you type. It is not on a server, so use Save revision to keep a copy or move it to another computer.' },
  { q: 'How do I save a revision and open it later?', a: 'Click Save revision at the top and name it. To open it again, choose Import previous revision on the Home page, or drop the file there.' },
  { q: 'What do green, yellow and red mean?', a: 'Green fits. Yellow could fit, but TAL engineering should review it. Red does not fit.' },
  { q: 'Why is a vehicle not compatible?', a: 'At least one must-pass check failed, such as load weight or lift height. In Vehicles, click Review fit to see which one.' },
  { q: 'How is the fleet size worked out?', a: 'From each flow’s distance, moves per hour and vehicle speed, with room for charging and busy times. In Sizing, click Show the math.' },
  { q: 'Why is there no price yet?', a: 'Software and professional services wait for a few answers. In ROM Pricing, click Inputs for pricing.' },
  { q: 'How do I send it to the customer?', a: 'In Presentation, check the slides, then download the PowerPoint or the PDF.' },
]

export const HELP: HelpSection[] = [
  {
    id: 'app',
    title: 'How this tool works',
    summary:
      `The Fleet Calculator turns your application requirements into a sized AGV/AMR fleet and a rough-order (ROM) proposal you can hand to a customer. You move left-to-right through six steps in the top ribbon. Nothing is required — fill in what you know and come back later; everything auto-saves to this browser.`,
    howTo: OVERVIEW_STEPS.filter(([id]) => visibleSteps().includes(id)).map(([id, name, text]) => `${name} (${stepNumber(id)}) — ${text}`),
    example: {
      title: 'The big picture, in one line',
      lines: [
        'Requirements in (loads, material flows, schedule) →',
        'qualified vehicles + how many of each →',
        'a CAPEX range, payback, and a PowerPoint proposal out.',
      ],
    },
    figure: { mock: 'app-flow', caption: 'The six steps, left to right — each feeds the next.' },
    tips: [
      'The Imperial / Metric toggle (top-right) only changes what’s displayed — every value is stored in imperial.',
      'Use Save revision (top-right) any time to keep a copy of the project as a file. To open it later, choose Import previous revision on Home. The presentation and workbook download from Presentation.',
      'The project header (REV / OPP / Customer / Project) is editable right in the top bar.',
    ],
  },
  {
    id: 'step0',
    eyebrow: 'Step 00',
    title: 'Start',
    summary:
      'Choose how to begin, and set the project header. Three big cards each start a project a different way; the panel above them holds the REV / OPP / Customer / Project / TAL Engineer fields that print on the proposal.',
    howTo: [
      'Start New — begin a blank project and fill the questionnaire yourself.',
      'Import Customer Questionnaire — upload a completed questionnaire (.json) to auto-fill Step 01.',
      'Import Previous Revision — upload an earlier export of this tool (.pdf or .json) to continue or re-revise a project.',
      'Fill in the Project Details panel (REV / OPP / Customer / Project / TAL Engineer) — it stays in sync with the top header.',
    ],
    example: {
      title: 'Example — a new revision of an existing quote',
      lines: [
        'You quoted "Riverside DC – Dock Replen" last month and need a Rev B.',
        'Pick Import Previous Revision → choose the saved .json.',
        'The new project lands on Step 01 with everything pre-filled; bump REV to B.',
      ],
    },
    figure: { mock: 'entry', shot: '/images/help/step0.png', caption: 'Step 00 — three ways to begin, with the Project Details panel above.' },
    tips: ['Importing is the fast path for a returning project or a new revision of one.'],
  },
  {
    id: 'step1',
    eyebrow: 'Step 01',
    title: 'Intake (optional)',
    summary:
      'Capture the project’s requirements. The form is grouped into three tiers — Vehicle Qualification, Fleet Sizing & Economics, and Proposal Details. Part A’s answers drive which vehicles qualify in Step 02; a grey tag names any other step that reads an answer. Nothing is required — you never have to fill everything to move on.',
    howTo: [
      'Work down the sections using the left nav; the meter tracks how many key qualification answers you’ve given.',
      'Answer what you’re moving (weight, unit type, size), how it transfers, the site/environment, your schedule, and the throughput & distances.',
      'Add each material flow as a row (Origin · Destination · Distance · Moves/hr). They carry straight into the Fleet Engine.',
      'Use the Imperial / Metric toggle for entry convenience — values store in imperial either way.',
    ],
    example: {
      title: 'Example — a pallet move',
      lines: [
        'Moving: 2,500 lb pallets, 48×40 in.',
        'Transfer: Lift, floor-to-floor.',
        'Schedule: 2 shifts × 8 h, Mon–Fri.',
        'Material flow: Receiving → Rack, 300 ft one-way, 30 moves/hr.',
      ],
    },
    figure: { mock: 'form', shot: '/images/help/step1.png', caption: 'Step 01 — the questionnaire. Fields marked * drive Step 02 matching; nothing is required to move on.' },
    tips: [
      'The red * marks the fields matched against vehicles in Step 02 — fill those first for a useful matrix.',
      'Partial input still flows through; you can refine numbers right up to the proposal.',
    ],
  },
  {
    id: 'step2',
    eyebrow: 'Step 02',
    title: 'Vehicles',
    summary:
      'TAL’s vehicles to browse and compare. Before Intake is answered it is a plain catalogue; once it is, each card shows whether it meets those requirements. It’s informational — no vehicle is chosen here. Selection happens later, implicitly, when you assign vehicles to material flows in the Fleet Engine.',
    howTo: [
      'Read each card’s light: GREEN passes every hard requirement and soft preference; YELLOW passes the hard ones but misses a soft preference; RED fails a hard requirement (weight, lift, temperature) — no override. Click a card’s requirement checks to see why, and to change the answer.',
      'Use the filters and search to narrow by status, category, or manufacturer.',
      'Flip a card to see the per-requirement detail and the full spec sheet.',
    ],
    example: {
      title: 'Example — reading a light',
      lines: [
        'A vehicle rated to 2,000 lb against your 2,500 lb load → RED (hard weight miss).',
        'A vehicle that lacks a requested certification → RED. A missing ISO 3691-4 is a YELLOW review.',
        'A vehicle that meets all of it → GREEN.',
      ],
    },
    figure: { mock: 'matrix', shot: '/images/help/step2.png', caption: 'Step 02 — each vehicle is a card with requirement checks and a green / yellow / red light.' },
    tips: [
      'No site answers yet? The cards show specs only — no lights. Answer Intake (or import an intake form) to add them.',
      'A RED light is a hard stop by design; the matrix stays conservative so the proposal is safe.',
    ],
  },
  {
    id: 'step3',
    eyebrow: 'Step 03',
    title: 'Fleet Engine',
    summary:
      'The whole sizing calculation on one page. You lay out each material flow and assign a vehicle; the tool computes cycle time, the raw vehicle count, the extra vehicles charging needs, and a buffer — and shows the running total live as a waterfall: base → + charging → × buffer → total.',
    howTo: [
      'For each material flow, pick the Vehicle, its Transfer type, the route speed, the round-trip Distance, and the Throughput (moves/hr).',
      'Open the Σ (sigma) on a row to see the exact cycle-time and vehicle-count math.',
      'Review the Charging section — runtime, recharge, and how many extra vehicles charging adds.',
      'Set the Buffer % — the one safety multiplier — and read the total fleet at the bottom.',
    ],
    example: {
      title: 'Example — the waterfall',
      lines: [
        '4.2 raw vehicles needed for the material flows → round up to 5 (base).',
        '+1 to cover charging downtime → 6.',
        '× 10% buffer → 7 vehicles sold.',
      ],
    },
    figure: { mock: 'engine', shot: '/images/help/step3.png', caption: 'Step 03 — material flows table and the live waterfall: base fleet → + charging → × buffer → total.' },
    tips: [
      'Vehicles are pooled per type across the whole project — grouping rows is just for organisation.',
      'Assigning a vehicle here is what “selects” it; Step 02 never picks for you.',
    ],
  },
  {
    id: 'step5',
    eyebrow: 'Step 05',
    title: 'ROM Pricing',
    summary:
      'The project quotation. Four priced categories — Hardware, Software, Professional services, and Adders — each with its own subtotal, closed by the total project investment. Underneath, a plain-English panel explains how the project scored: one complexity result for the whole fleet, because complexity comes from the site and the program, not from which chassis you picked.',
    howTo: [
      'Read the quotation top to bottom — Hardware itemizes per vehicle type; Software and Professional services are single fleet-wide lines.',
      'Pick options (warranty, support, training) below the quote — each applies once to the project total, never per vehicle.',
      'Check the scoring panel: each axis shows its tier (Tier 1, 2 or 3) and the plain-English reasons behind it. Open “Show scoring detail” for the point math.',
      'To price a bucket at a different tier than its score, use the small “Priced at” drop-down in the top corner of its question pop-up — one tier for the whole fleet.',
      'The return on investment (CAPEX, payback, net benefit) is on 06 Presentation, under the Financials and ROI slides.',
    ],
    example: {
      title: 'Example — a three-chassis fleet',
      lines: [
        'Hardware $2.40M itemized across CB18 ×4, M10 ×6, 8HBC40A ×5.',
        'Professional services $99.9K — charged once, because one fleet manager runs all three chassis.',
        'Scored Standard (2 of 3): an 11–20 unit fleet, a 500K+ sq ft facility, a customer new to AGVs.',
      ],
    },
    tips: [
      'Professional services covers integration, commissioning, startup support, and project management as one line — and is charged once per fleet-manager platform, not per vehicle type.',
      'Options are project-wide — checking one adds it once to the total, however many chassis types you have.',
      'A vehicle with no price range on file is skipped with a note, not silently priced at zero.',
    ],
  },
  {
    id: 'step6',
    eyebrow: 'Step 06',
    title: 'Presentation',
    summary:
      'Where the work leaves the tool. Review the presentation slide by slide — the preview shows exactly what each slide will say — then download it.',
    howTo: [
      'Click a slide in the list to preview it. Untick a slide to leave it out; the product slides list only the vehicles in the fleet.',
      'A slide marked Needs input says what is missing, with a link to the step that fixes it.',
      'On the Financials and ROI slides, set the inputs below the preview — operators, labor rate, operating days, maintenance and service life — and the slide redraws. CAPEX is the ROM Pricing total.',
      'Download the PowerPoint (editable, in the TAL template), a PDF (choose Save as PDF in the print dialog), or the Internal model workbook. Save revision keeps the project itself, to open again later.',
    ],
    tips: [
      'If the quote is withheld for missing answers, the presentation still builds and reads “Not priced” where a figure would be.',
      'After Save revision you can carry on as the next revision, so the saved one stays as it was sent.',
    ],
  },
]
