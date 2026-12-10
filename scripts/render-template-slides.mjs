// Render the TAL template's own slides (the ones the deck uses as is) to pictures for the 06 ROM
// Presentation preview. Run after the template changes:  npm run render:template
//
// Needs LibreOffice (`soffice`), poppler (`pdftoppm`) and the Toyota Type font installed on this
// machine (copy public/fonts/ToyotaType-*.otf into ~/.fonts and run `fc-cache -f`) — otherwise the
// pictures fall back to another font. The app has no server, so this runs once here, not in the browser.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const TEMPLATE = 'public/templates/tal-rom-template.pptx'
const OUT = 'public/templates/slides'
// Cover, company (2–10), vehicle overviews (11–17), services (29–32), why TAL (33), contact (34).
const SLIDES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 29, 30, 31, 32, 33, 34]

const fonts = execFileSync('fc-list', [':family=Toyota Type'], { encoding: 'utf8' })
if (!fonts.trim()) {
  console.error('Toyota Type is not installed — copy public/fonts/ToyotaType-*.otf to ~/.fonts and run fc-cache -f.')
  process.exit(1)
}

const work = mkdtempSync(join(tmpdir(), 'tal-template-'))
try {
  execFileSync('soffice', ['--headless', '--convert-to', 'pdf', '--outdir', work, TEMPLATE], { stdio: 'ignore' })
  const pdf = join(work, 'tal-rom-template.pdf')
  rmSync(OUT, { recursive: true, force: true })
  mkdirSync(OUT, { recursive: true })
  for (const n of SLIDES) {
    execFileSync('pdftoppm', ['-f', String(n), '-l', String(n), '-jpeg', '-jpegopt', 'quality=78',
      '-scale-to-x', '1280', '-scale-to-y', '-1', '-singlefile', pdf, join(work, `s${n}`)])
    renameSync(join(work, `s${n}.jpg`), join(OUT, `${String(n).padStart(2, '0')}.jpg`))
  }
  console.log(`Rendered ${readdirSync(OUT).length} slides to ${OUT}`)
} finally {
  rmSync(work, { recursive: true, force: true })
}
