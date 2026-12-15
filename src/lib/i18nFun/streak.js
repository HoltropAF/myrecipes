const en = {
  title: 'Cooking streak',
  weeks: (n) => (n === 1 ? '1 week in a row' : `${n} weeks in a row`),
  start: 'Cook something this week to start a streak.',
  done: 'You have cooked this week. Nicely done.',
  risk: 'Cook something this week to keep it going.',
  best: (n) => `Best: ${n}.`,
  dotsLabel: (cooked, total) => `Cooked in ${cooked} of the last ${total} weeks`,
}
const nl = {
  title: 'Kookreeks',
  weeks: (n) => (n === 1 ? '1 week achter elkaar' : `${n} weken achter elkaar`),
  start: 'Kook deze week iets om een reeks te starten.',
  done: 'Je hebt deze week gekookt. Mooi zo.',
  risk: 'Kook deze week iets om de reeks vol te houden.',
  best: (n) => `Beste: ${n}.`,
  dotsLabel: (cooked, total) => `Gekookt in ${cooked} van de afgelopen ${total} weken`,
}
export default { en, nl }
