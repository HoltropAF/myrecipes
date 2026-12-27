// Interface texts for the Explore tab in Meal Prep. The texts about each
// vegetable, herb and cuisine are in src/lib/exploreContent.js.

const en = {
  week: 'Week', explore: 'Explore', view: 'Meal Prep view',
  season: 'Season', herbs: 'Herbs & spices', cuisines: 'Cuisines',
  month: 'Month', all: 'All', vegetables: 'Vegetables', fruit: 'Fruit', fresh: 'Herbs', spices: 'Spices',
  seasonNote: 'For vegetables and fruit grown in the Netherlands, stored ones included. Months are approximate.',
  count: n => n === 0 ? '' : n === 1 ? '1 recipe' : `${n} recipes`,
  until: month => `In season until ${month}`,
  lastMonth: 'Last month of its season',
  back: month => `Back in ${month}`,
  herbTitle: 'Herbs and spices', goesWith: 'Goes with', choosing: 'Choosing', keeping: 'Keeping', cooking: 'Cooking', using: 'How to use it',
  table: 'At the table', dishes: 'Dishes to know',
  yourRecipes: 'In your recipes', none: 'None of your recipes match this yet.',
  noneCuisine: tag => `None of your recipes match this yet. Give a recipe the tag “${tag}” to see it here.`,
  now: 'Good with, in season now', later: 'Good with, later in the year',
  ending: 'Ending soon', starting: 'New this month', full: 'In full season',
  history: 'History', fun: 'Did you know', flavours: 'In the cupboard', cuisineNow: 'In season for this now',
  tip: name => `Also good with ${name.toLowerCase()}`,
  plan: 'Plan', planLabel: title => `Plan ${title}`, close: 'Close', goBack: 'Back', min: 'min',
  seasonMonths: months => `In season: ${months}`,
}

const nl = {
  week: 'Week', explore: 'Ontdek', view: 'Weergave van het weekmenu',
  season: 'Seizoen', herbs: 'Kruiden', cuisines: 'Keukens',
  month: 'Maand', all: 'Alles', vegetables: 'Groente', fruit: 'Fruit', fresh: 'Kruiden', spices: 'Specerijen',
  seasonNote: 'Voor groente en fruit uit Nederland, ook uit de bewaring. De maanden zijn bij benadering.',
  count: n => n === 0 ? '' : n === 1 ? '1 recept' : `${n} recepten`,
  until: month => `In het seizoen tot en met ${month}`,
  lastMonth: 'Laatste maand van het seizoen',
  back: month => `Weer vanaf ${month}`,
  herbTitle: 'Kruiden en specerijen', goesWith: 'Lekker met', choosing: 'Kiezen', keeping: 'Bewaren', cooking: 'Klaarmaken', using: 'Zo gebruik je het',
  table: 'Aan tafel', dishes: 'Bekende gerechten',
  yourRecipes: 'In jouw recepten', none: 'Nog geen van je recepten past hierbij.',
  noneCuisine: tag => `Nog geen van je recepten past hierbij. Geef een recept de tag “${tag}” om het hier te zien.`,
  now: 'Past bij, nu in het seizoen', later: 'Past bij, later in het jaar',
  ending: 'Bijna voorbij', starting: 'Nieuw deze maand', full: 'Volop in het seizoen',
  history: 'Geschiedenis', fun: 'Wist je dat', flavours: 'In de voorraadkast', cuisineNow: 'Hiervoor nu in het seizoen',
  tip: name => `Ook lekker bij ${name.toLowerCase()}`,
  plan: 'Plan', planLabel: title => `${title} plannen`, close: 'Sluiten', goBack: 'Terug', min: 'min',
  seasonMonths: months => `In het seizoen: ${months}`,
}

export default { en, nl }
