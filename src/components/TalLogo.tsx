/* eslint-disable @next/next/no-img-element -- static brand SVG sized by CSS */

/** The TAL logo: the official red mark, the same in both themes, with white band lettering. */
export function TalLogo({ className }: { className: string }) {
  return <img className={className} src="/assets/TAL-Logo.svg" alt="Toyota Automated Logistics" />
}
