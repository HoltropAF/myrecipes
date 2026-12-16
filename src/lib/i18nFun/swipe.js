const en = {
  menu: 'Quick actions', menuFor: (title) => `Quick actions for ${title}`,
  addFav: 'Add to favourites', removeFav: 'Remove from favourites', collections: 'Collections', noCollections: 'No collections yet. Create one from the Recipes tab.',
  favAdded: (title) => `${title} added to favourites`, favRemoved: (title) => `${title} removed from favourites`,
  colAdded: (title, col) => `${title} added to ${col}`, colRemoved: (title, col) => `${title} removed from ${col}`,
  failed: 'That did not work. Try again.', close: 'Close',
  tip: 'Tip: swipe a card right to favourite it, left for collections, or tap the ⋯ button.', gotIt: 'Got it',
}
const nl = {
  menu: 'Snelle acties', menuFor: (title) => `Snelle acties voor ${title}`,
  addFav: 'Aan favorieten toevoegen', removeFav: 'Uit favorieten halen', collections: 'Collecties', noCollections: 'Nog geen collecties. Maak er een via het tabblad Recepten.',
  favAdded: (title) => `${title} toegevoegd aan favorieten`, favRemoved: (title) => `${title} uit favorieten gehaald`,
  colAdded: (title, col) => `${title} toegevoegd aan ${col}`, colRemoved: (title, col) => `${title} uit ${col} gehaald`,
  failed: 'Dat is niet gelukt. Probeer het opnieuw.', close: 'Sluiten',
  tip: 'Tip: veeg een kaart naar rechts voor favoriet, naar links voor collecties, of tik op de ⋯-knop.', gotIt: 'Begrepen',
}
export default { en, nl }
