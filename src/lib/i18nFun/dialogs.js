const en = {
  deleteTitle: (name) => `Delete “${name}”?`,
  deleteBody: 'This can’t be undone.',
  deleteConfirm: 'Yes, delete',
  collectionBody: (n) => `Your ${n === 1 ? '1 recipe stays' : n + ' recipes stay'} in the cookbook; only this collection is removed.`,
  cancel: 'Cancel',
}
const nl = {
  deleteTitle: (name) => `“${name}” verwijderen?`,
  deleteBody: 'Dit kan niet ongedaan worden gemaakt.',
  deleteConfirm: 'Ja, verwijderen',
  collectionBody: (n) => `Je ${n === 1 ? '1 recept blijft' : n + ' recepten blijven'} in je kookboek; alleen deze collectie verdwijnt.`,
  cancel: 'Annuleren',
}
export default { en, nl }
