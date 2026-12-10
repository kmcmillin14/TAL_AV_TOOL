import { redirect } from 'next/navigation'

// Step 4 (Fleet Simulation) is not part of this app; an old link to it opens Pricing.
export default async function Step4Redirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  redirect(`/projects/${id}/step5`)
}
