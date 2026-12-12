/* eslint-disable @next/next/no-img-element -- static brand SVG sized by CSS */

/** The TAL logo: the official red mark, the same in both themes. The band lettering is cut out, so it shows the page: white on light, dark on dark. */
export function TalLogo({ className }: { className: string }) {
  return <img className={className} src="/assets/TAL-Logo-Original.svg" alt="Toyota Automated Logistics" />
}
