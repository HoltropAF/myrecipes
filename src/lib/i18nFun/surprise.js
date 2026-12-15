const en = {
  open: 'Surprise me', title: 'Surprise me', close: 'Close', collection: 'Collection', category: 'Category', tag: 'Tag', any: 'Anything',
  ready: (n) => `${n} ${n === 1 ? 'recipe' : 'recipes'} in the draw. Ready?`,
  roll: 'Roll', again: 'Roll again', rolling: 'Rolling…', open_recipe: 'Open recipe',
  emptyTitle: 'Nothing in the draw', emptyBody: 'Try a different collection, category or tag.',
}
const nl = {
  open: 'Verras me', title: 'Verras me', close: 'Sluiten', collection: 'Collectie', category: 'Categorie', tag: 'Tag', any: 'Alles',
  ready: (n) => `${n} ${n === 1 ? 'recept' : 'recepten'} in de loting. Klaar?`,
  roll: 'Gooi', again: 'Opnieuw gooien', rolling: 'Aan het rollen…', open_recipe: 'Recept openen',
  emptyTitle: 'Niets in de loting', emptyBody: 'Probeer een andere collectie, categorie of tag.',
}
export default { en, nl }
