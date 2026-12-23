// The walkthrough's stops, in order: one list serves both *Full walkthrough* (all of them, in the example
// project) and *Show me this step* (one step's). `at` is the `data-tour` name on the real control.

export interface TourStop { step: number; at: string; title: string; body: string }

/** Where a step's stops begin. */
export const firstStop = (step: number) => TOUR_STOPS.findIndex(s => s.step === step)

export const TOUR_STOPS: TourStop[] = [
  { step: 0, at: 'details', title: 'Name the project', body: 'The names here print on the customer’s deck.' },
  { step: 0, at: 'questions', title: 'Not sure which vehicle fits?', body: 'Answer the site questions, or import the customer’s questionnaire.' },
  { step: 0, at: 'library', title: 'Already know the vehicle?', body: 'Open the library and go on to sizing.' },

  { step: 1, at: 'loads', title: 'Start with the load', body: 'Its type, size and weight rule out the most vehicles.' },
  { step: 1, at: 'progress', title: 'See how far you are', body: 'Nothing is required. Each answer checks the vehicles again.' },
  { step: 1, at: 'see-library', title: 'Then see what fits', body: 'This count updates as you answer. Open the library to see why.' },

  { step: 2, at: 'requirements', title: 'What is being checked', body: 'These come from your Intake answers.' },
  { step: 2, at: 'fit', title: 'Green, yellow or red', body: 'Fits, needs a review, or does not fit. Open Review fit to see each check.' },
  { step: 2, at: 'view-3d', title: 'Look closer', body: 'Turn the vehicle, load it, and see its turns and aisle width.' },

  { step: 3, at: 'add-flow', title: 'Add a flow for each move', body: 'One flow is a load going from one place to another. Pick the vehicle for it.' },
  { step: 3, at: 'distance', title: 'How far, how often', body: 'Distance and moves per hour set how many vehicles you need.' },
  { step: 3, at: 'fleet', title: 'Your fleet', body: 'The total updates as you type. Show the math explains it.' },

  { step: 5, at: 'price-inputs', title: 'Answer what sets the price', body: 'Software and services are priced once their questions are answered.' },
  { step: 5, at: 'add-option', title: 'Choose options', body: 'Add TAL’s standard options, such as extended warranty.' },
  { step: 5, at: 'total', title: 'Total investment', body: 'A budgetary range, not a final quote.' },

  { step: 6, at: 'slides', title: 'Check the slides', body: 'Untick any you do not want. Needs input means an answer is missing.' },
  { step: 6, at: 'preview', title: 'See what the customer sees', body: 'The preview is the deck. If something is missing, a link takes you to it.' },
  { step: 6, at: 'download', title: 'Download the deck', body: 'It opens in PowerPoint, ready to edit or send. Save revision keeps the project to open later.' },
]
