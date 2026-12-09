import { loadVehicleLibrary, withoutPricing } from '@/src/lib/vehicleLibrary'

export async function GET() {
  try {
    const vehicles = await loadVehicleLibrary()
    // The questionnaire-only deployment serves this route without sign-in: no prices there.
    return Response.json(process.env.QUESTIONNAIRE_ONLY ? vehicles.map(withoutPricing) : vehicles)
  } catch (err) {
    console.error('GET /api/vehicles error:', err)
    return Response.json({ error: 'Failed to load vehicles' }, { status: 500 })
  }
}
