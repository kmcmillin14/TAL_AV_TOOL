import type { PartialProjectFormData } from '@/src/lib/validations/schemas'

/** A filled-in questionnaire for the header's Example button: shows a customer (or a rep
 *  walking one through it) what a complete answer looks like. Fictional company and people;
 *  imperial storage like every saved answer. Kept valid against partialProjectSchema
 *  (src/lib/__tests__/exampleAnswers.test.ts). */
export const EXAMPLE_ANSWERS: PartialProjectFormData = {
  submissionType: 'customer',
  customerContactName: 'Jordan Rivera',
  customerContactRole: 'Operations manager',
  customerContactEmail: 'jordan.rivera@example.com',
  customerContactPhone: '(555) 555-0123',
  customerName: 'Example Foods Inc.',
  facilityAddress: { street: '100 Example Way', city: 'Columbus', state: 'OH', zip: '43215' },
  facilityLocation: '100 Example Way, Columbus, OH 43215',
  projectName: 'DC automation phase 1',
  isRfq: false,

  projectDrivers: ['Labor availability', 'Safety'],
  currentProcess: 'Two forklift drivers per shift move pallets from the end of the packaging lines to racking.',
  fullyBurdenedRateUsdPerYear: 65000,
  operatorsPerShift: 2,
  hasExistingAutomation: false,
  hasAgvExperience: false,

  loads: [
    { id: 'example-load-1', unitType: 'Standard Pallet', palletSubtype: 'GMA (48×40)', lengthIn: 48, widthIn: 40, heightIn: 60, weightLbs: 2200 },
    { id: 'example-load-2', unitType: 'Standard Pallet', palletSubtype: 'Euro (47.2×31.5)', lengthIn: 47.2, widthIn: 31.5, heightIn: 55, weightLbs: 1800 },
  ],
  unitLoadTypes: ['Standard Pallet'],
  palletEntryType: 'block',
  palletMaterial: 'wooden',

  transferType: 'forklift',
  pickContext: 'Conveyor',
  pickHeightFt: 3,
  dropContext: 'Selective racking',
  dropHeightFt: 12,
  palletStacking: 'no',
  dwellTimeSec: 30,

  requiredThroughputPerHour: 40,
  peakThroughputPerHour: 60,
  avgDistanceFt: 300,
  distanceType: 'one_way',
  seasonalityNote: 'Q4 peak, about +30%',
  shiftsPerDay: 2,
  hoursPerShift: 8,
  operatingDaysPattern: 'Mon–Fri',
  breaksPerShift: 2,
  breakDurationMin: 15,

  facilitySizeSqFt: 120000,
  dockDoors: 12,
  driveAisleWidthFt: 12,
  rackingAisleWidthFt: 10,
  floorCondition: 'Standard',
  outdoorRequired: false,
  temperatureEnvironment: 'ambient',
  sharedTrafficTypes: ['Pedestrians', 'Manual forklifts'],
  rampRequired: false,
  networkReady: true,
  siteWalkthroughAvailable: true,
  cadAvailable: true,

  wmsRequired: false,
  barcodeScanningRequired: false,
  storageTrackingRequired: false,

  projectStage: 'budgeting',
  budgetMin: 500_000,
  budgetMax: 1_000_000,
  roiTargetYears: 3,
  toyotaRaymondPartnership: true,
  toyotaRaymondDealer: 'Example Lift Co.',

  vehicleTypesOfInterest: ['Automated forklift'],
  projectNotes: 'Example answers — replace them with your own.',
}
