import { useEffect, useRef, useState } from 'react'
import { useT } from '../lib/i18n'
import { addRecipeToNotebook, MAX_FRIDGE_RECIPES, readNotebook } from '../lib/notebookPreferences'

export default function FridgeShoppingOffer({ recipe, recipes, scope, onClose }) {
  const { lang } = useT()
  const nl = lang === 'nl'
  const dialog = useRef(null)
  const [replacing, setReplacing] = useState(false)
  const [error, setError] = useState(false)
  const { recipeIds, foodItems } = readNotebook(scope)
  const entries = [
    ...recipeIds.map(id => recipes.find(item => item.id === id) || { id, title: nl ? 'Onbeschikbaar recept' : 'Unavailable recipe' }),
    ...foodItems,
  ]
  const full = entries.length >= MAX_FRIDGE_RECIPES

  useEffect(() => { dialog.current.showModal() }, [])

  function add(replacementId) {
    const result = addRecipeToNotebook(scope, recipe.id, replacementId)
    if (result === 'saved') onClose()
    else if (result === 'full') setReplacing(true)
    else setError(true)
  }

  return <dialog ref={dialog} onClose={onClose} className="notebook-dialog notebook-action-sheet" aria-labelledby="fridge-shopping-title">
    <h2 id="fridge-shopping-title">{replacing
      ? (nl ? 'Welk item wil je vervangen?' : 'What would you like to replace?')
      : (nl ? 'Ook op je koelkastlijst zetten?' : 'Add to your fridge list too?')}</h2>
    <p>{recipe.title}</p>
    {full && !replacing && <p>{nl ? 'Alle zes plekken zijn bezet. Je kunt één item vervangen.' : 'All six spots are filled. You can replace one item.'}</p>}
    {replacing && <ul className="notebook-dinner-list">
      {entries.map(item => <li key={item.id}>
        <button type="button" onClick={() => add(item.id)}><span>{item.title}</span><span aria-hidden="true">›</span></button>
      </li>)}
    </ul>}
    {error && <p role="alert">{nl ? 'De koelkastlijst kon niet worden opgeslagen.' : 'The fridge list could not be saved.'}</p>}
    <div className="notebook-dialog-actions">
      <button type="button" onClick={onClose}>{nl ? 'Overslaan' : 'Skip'}</button>
      {!replacing && <button className="notebook-action-primary" type="button" onClick={() => full ? setReplacing(true) : add()}>
        {full ? (nl ? 'Item vervangen' : 'Replace an item') : (nl ? 'Toevoegen' : 'Add')}
      </button>}
    </div>
  </dialog>
}
