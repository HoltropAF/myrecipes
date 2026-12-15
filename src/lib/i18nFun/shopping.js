const en = {
  share: 'Share list', shared: 'List shared', copied: 'List copied to the clipboard', shareFailed: 'Could not share the list', shareEmpty: 'Nothing left to share.', title: 'Shopping list',
  removed: (n) => (n === 1 ? '1 item removed' : `${n} items removed`), restored: 'Items put back',
}
const nl = {
  share: 'Lijst delen', shared: 'Lijst gedeeld', copied: 'Lijst gekopieerd naar het klembord', shareFailed: 'Delen is niet gelukt', shareEmpty: 'Niets meer om te delen.', title: 'Boodschappenlijst',
  removed: (n) => (n === 1 ? '1 item verwijderd' : `${n} items verwijderd`), restored: 'Items teruggezet',
}
export default { en, nl }
