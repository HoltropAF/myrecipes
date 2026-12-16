const en = {
  days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  when: 'When you cook',
  busiest: (day, weekend) => `Mostly ${day}. ${weekend}% of your cooks are on the weekend.`,
  cookedVsSaved: 'Cooked vs saved',
  cookedLine: (cooked, total, waiting) => `You have cooked ${cooked} of your ${total} recipes. ${waiting} ${waiting === 1 ? 'is' : 'are'} still waiting.`,
  ingredients: 'Ingredients you use most',
}
const nl = {
  days: ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'],
  when: 'Wanneer je kookt',
  busiest: (day, weekend) => `Vooral ${day}. ${weekend}% van je kookbeurten is in het weekend.`,
  cookedVsSaved: 'Gekookt of bewaard',
  cookedLine: (cooked, total, waiting) => `Je hebt ${cooked} van je ${total} recepten gekookt. ${waiting} ${waiting === 1 ? 'wacht' : 'wachten'} nog.`,
  ingredients: 'Ingrediënten die je het vaakst gebruikt',
}
export default { en, nl }
