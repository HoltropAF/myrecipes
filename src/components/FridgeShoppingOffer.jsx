import { useEffect, useRef, useState } from 'react'
import { useT } from '../lib/i18n'
import { addRecipeToNotebook, MAX_FRIDGE_RECIPES, readNotebook } from '../lib/notebookPreferences'

export default function FridgeShoppingOffer({ recipe, recipes, scope, onClose }) {
  const { t } = useT()
  const dialog = useRef(null)
  const [replacing, setReplacing] = useState(false)
  const [error, setError] = useState(false)
  const { recipeIds, foodItems } = readNotebook(scope)
  const entries = [
    ...recipeIds.map(id => recipes.find(item => item.id === id) || { id, title: t('inline.unavailable_recipe') }),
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
      ? (t('inline.what_would_you_like_to'))
      : (t('inline.add_to_your_fridge_list'))}</h2>
    <p>{recipe.title}</p>
    {full && !replacing && <p>{t('inline.all_six_spots_are_filled')}</p>}
    {replacing && <ul className="notebook-dinner-list">
      {entries.map(item => <li key={item.id}>
        <button type="button" onClick={() => add(item.id)}><span>{item.title}</span><span aria-hidden="true">›</span></button>
      </li>)}
    </ul>}
    {error && <p role="alert">{t('inline.the_fridge_list_could_not')}</p>}
    <div className="notebook-dialog-actions">
      <button type="button" onClick={onClose}>{t('inline.skip')}</button>
      {!replacing && <button className="notebook-action-primary" type="button" onClick={() => full ? setReplacing(true) : add()}>
        {full ? (t('inline.replace_an_item')) : (t('inline.add'))}
      </button>}
    </div>
  </dialog>
}
