// The five-step add/edit recipe wizard (title, ingredients, steps, extras,
// variant). Saves to the recipes table and uploads the photo to recipe-photos.

import { useEffect, useRef, useState } from 'react'
import { haptic } from '../lib/haptics'
import { formatIngredientRow, parseIngredientBlock } from '../lib/ingredientParser'
import { parseStepBlock } from '../lib/stepParser'
import './wizard/recipe-editor.css'
import { supabase } from '../lib/supabase'
import { useT } from '../lib/i18n'
import TitleStep from './wizard/TitleStep'
import IngredientsStep from './wizard/IngredientsStep'
import StepsStep from './wizard/StepsStep'
import ExtrasStep, { PickOrNew } from './wizard/ExtrasStep'
import RecipeEditorPhoto from './wizard/RecipeEditorPhoto'
import { cropRecipePhoto } from './wizard/cropRecipePhoto'
import VariantStep from './wizard/VariantStep'

const STEPS = ['title', 'ingredients', 'steps', 'extras', 'variant']

const MAX_PHOTO_BYTES = 8 * 1024 * 1024 // 8 MB

const emptyGroup = () => ({ group: null, items: [] })

// The bucket is public and served from our own domain, so only accept real
// raster images. An unchecked extension also let junk (or an SVG carrying
// script) through under a trusted-looking URL.
const ALLOWED_PHOTO_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }

async function uploadPhoto(file, userId, t, suffix = '') {
  const ext = ALLOWED_PHOTO_TYPES[file.type]
  if (!ext) throw new Error(t('wizard.photoTypeError'))
  if (file.size > MAX_PHOTO_BYTES) throw new Error(t('wizard.photoSizeError'))
  const path = `${userId}/${Date.now()}${suffix}.${ext}`
  const { error: uploadError } = await supabase.storage
    .from('recipe-photos')
    .upload(path, file, { contentType: file.type, upsert: false })
  if (uploadError) throw uploadError
  const { data: urlData } = supabase.storage.from('recipe-photos').getPublicUrl(path)
  return urlData.publicUrl
}

export default function AddRecipeWizard({ onClose, onSaved, existingCategories = [], existingSubcategories = {}, existingGroups = [], existingTags = [], existingRecipe = null, initialRecipe = null, prefillCategory = null, collections = [], backHandlerRef, initialStep = 0, onSwitchToImport = null }) {
  const { t, lang } = useT()
  const isEditing = !!existingRecipe
  const seed = existingRecipe || initialRecipe
  const initialMethod = (initialRecipe?.steps || []).flatMap(group => group.items.map(item => item.content)).join('\n')
  const importedGroups = (initialRecipe?.ingredients || []).map((group, index) => ({ id: index, name: group.group || '', text: group.items.map(formatIngredientRow).join('\n') }))
  const [stepIndex, setStepIndex] = useState(initialStep)
  const nl = lang === 'nl'
  const confirmation = useRef(null)
  const pendingAction = useRef(null)
  const [activeTab, setActiveTab] = useState(0)
  const [collectionId, setCollectionId] = useState('')
  const [crop, setCrop] = useState(null)
  const savedRecipe = useRef(null)
  const [dirty, setDirty] = useState(Boolean(initialRecipe))
  const [method, setMethod] = useState(initialMethod)
  const [manualGroups, setManualGroups] = useState(importedGroups)

  const [saving, setSaving] = useState(false)
  function leave(action) {
    if (saving) return
    if (!dirty) { action(); return }
    pendingAction.current = action
    confirmation.current.returnValue = ''
    confirmation.current.showModal()
  }

  useEffect(() => {
    if (!backHandlerRef) return
    backHandlerRef.current = () => {
      if (saving) return false
      if (!dirty || isEditing) { onClose(); return }
      if (!confirmation.current.open) {
        pendingAction.current = onClose
        confirmation.current.returnValue = ''
        confirmation.current.showModal()
      }
      return false
    }
    return () => { backHandlerRef.current = null }
  }, [backHandlerRef, dirty, isEditing, onClose, saving])

  function changeGroup(id, change) {
    setManualGroups(current => current.map(group => group.id === id ? { ...group, ...change } : group))
  }
  const [error, setError] = useState(null)

  // Form state — pre-filled from existingRecipe when editing
  const [title, setTitle] = useState(seed?.title || '')
  const [tagline, setTagline] = useState(seed?.tagline || '')

  const [ingredientGroups, setIngredientGroups] = useState(
    seed?.ingredients?.length ? seed.ingredients : [emptyGroup()]
  )
  const [ingredientPaste, setIngredientPaste] = useState('')
  const [showIngredientGrouping, setShowIngredientGrouping] = useState(
    (seed?.ingredients?.length || 0) > 1
  )

  const [stepGroups, setStepGroups] = useState(
    seed?.steps?.length ? seed.steps : [{ group: t('stepsStep.commonSections')[0], items: [] }]
  )
  // Keyed by group index — StepsStep renders one paste box per section.
  const [stepPaste, setStepPaste] = useState({})

  const [servings, setServings] = useState(seed?.servings ? String(seed.servings) : '')
  const [totalMinutes, setTotalMinutes] = useState(seed?.total_minutes ? String(seed.total_minutes) : '')
  const [category, setCategory] = useState(seed?.category || prefillCategory?.category || '')
  const [subcategory, setSubcategory] = useState(seed?.subcategory || prefillCategory?.subcategory || '')
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(seed?.photo_url || null)
  const [notes, setNotes] = useState(seed?.notes || '')
  const [tags, setTags] = useState(seed?.tags || [])
  const [fridgeStorage, setFridgeStorage] = useState(seed?.fridge_storage || '')
  const [freezerFriendly, setFreezerFriendly] = useState(seed?.freezer_friendly ?? null)
  const [reheatInstructions, setReheatInstructions] = useState(seed?.reheat_instructions || '')
  const [prepAhead, setPrepAhead] = useState(seed?.prep_ahead || '')

  // Variants — support multiple (existing recipes like Gyoza/Tiramisu have several)
  const [variants, setVariants] = useState(seed?.variants || [])
  const [variantLabel, setVariantLabel] = useState('')
  const [variantIngredientGroups, setVariantIngredientGroups] = useState([emptyGroup()])
  const [variantIngredientPaste, setVariantIngredientPaste] = useState('')
  const [variantStepGroups, setVariantStepGroups] = useState([{ group: t('stepsStep.commonSections')[0], items: [] }])
  const [variantStepPaste, setVariantStepPaste] = useState('')
  const [variantPhotoFile, setVariantPhotoFile] = useState(null)
  const [variantPhotoPreview, setVariantPhotoPreview] = useState(null)
  const [editingVariantId, setEditingVariantId] = useState(null)

  const step = STEPS[stepIndex]
  const goNext = () => setStepIndex(i => Math.min(i + 1, STEPS.length - 1))
  const goBack = () => setStepIndex(i => Math.max(i - 1, 0))

  const handlePhotoChange = (file) => {
    setPhotoFile(file)
    if (file) {
      const reader = new FileReader()
      reader.onload = () => setPhotoPreview(reader.result)
      reader.readAsDataURL(file)
    } else {
      setPhotoPreview(null)
    }
  }

  // Pasted straight from e.g. a Google Images result — stored as a link rather
  // than uploaded, so nothing needs downloading to the device first.
  const handlePhotoUrlPaste = (url) => {
    setPhotoFile(null)
    setPhotoPreview(url)
  }

  const handleVariantPhotoChange = (file) => {
    setVariantPhotoFile(file)
    if (file) {
      const reader = new FileReader()
      reader.onload = () => setVariantPhotoPreview(reader.result)
      reader.readAsDataURL(file)
    } else {
      setVariantPhotoPreview(null)
    }
  }

  const handleVariantPhotoUrlPaste = (url) => {
    setVariantPhotoFile(null)
    setVariantPhotoPreview(url)
  }

  const resetVariantForm = () => {
    setEditingVariantId(null)
    setVariantLabel('')
    setVariantIngredientGroups([emptyGroup()])
    setVariantStepGroups([{ group: t('stepsStep.commonSections')[0], items: [] }])
    setVariantPhotoFile(null)
    setVariantPhotoPreview(null)
  }

  const startEditingVariant = (variant) => {
    setEditingVariantId(variant.id)
    setVariantLabel(variant.label)
    setVariantIngredientGroups(variant.ingredients?.length ? variant.ingredients : [emptyGroup()])
    setVariantStepGroups(variant.steps?.length ? variant.steps : [{ group: t('stepsStep.commonSections')[0], items: [] }])
    setVariantPhotoFile(null)
    setVariantPhotoPreview(variant.photo_url || null)
  }

  const addCurrentVariant = () => {
    if (!variantLabel.trim()) return
    const ingredients = variantIngredientGroups
      .map(g => ({ ...g, items: g.items.filter(item => item.name.trim().length > 0) }))
      .filter(g => g.items.length > 0)
    const steps = variantStepGroups
      .map(g => ({ ...g, items: g.items.filter(item => item.content.trim().length > 0) }))
      .filter(g => g.items.length > 0)

    if (editingVariantId) {
      setVariants(prev => prev.map(v => v.id === editingVariantId ? {
        ...v, label: variantLabel.trim(), ingredients, steps,
        photoFile: variantPhotoFile,
        photo_url: variantPhotoFile ? null : variantPhotoPreview,
      } : v))
    } else {
      setVariants(prev => [...prev, {
        id: `var_${Date.now()}`,
        label: variantLabel.trim(),
        ingredients,
        steps,
        // photoFile is stripped and uploaded (or dropped if it's a pasted
        // link already) in handleSave — it can't be stored as JSON as-is.
        photoFile: variantPhotoFile,
        photo_url: variantPhotoFile ? null : variantPhotoPreview,
      }])
    }
    resetVariantForm()
  }

  const removeVariant = (id) => {
    setVariants(prev => prev.filter(v => v.id !== id))
    if (editingVariantId === id) resetVariantForm()
  }

  const hasIngredients = [ingredientPaste, ...manualGroups.map(group => group.text)].some(text => text.trim())
  const canSaveNew = Boolean(title.trim() && hasIngredients && method.trim())

  const handleSave = async () => {
    if (saving || (!isEditing && !canSaveNew)) return
    const savedIngredients = isEditing ? ingredientGroups : [
      { group: null, items: parseIngredientBlock(ingredientPaste) },
      ...manualGroups.map(({ id, name, text }) => ({ group: name.trim() || null, items: importedGroups[id]?.text === text ? initialRecipe.ingredients[id].items : parseIngredientBlock(text) })),
    ]
    const savedSteps = isEditing || (initialRecipe && method === initialMethod) ? stepGroups : [{ group: t('stepsStep.commonSections')[0], items: parseStepBlock(method) }]
    if (!isEditing && (!savedIngredients.some(group => group.items.length) || !savedSteps.some(group => group.items.some(item => item.content.trim())))) {
      setError(nl ? 'Vul minstens één ingrediënt en één bereidingsstap in.' : 'Enter at least one ingredient and one method step.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const { data: userData } = await supabase.auth.getUser()
      const user_id = userData?.user?.id
      if (!user_id) throw new Error('Not signed in')

      const cropped = !isEditing && crop && photoPreview ? await cropRecipePhoto(photoFile || photoPreview, crop) : null
      const uploadFile = cropped || photoFile
      let photo_url = existingRecipe?.photo_url || null
      if (uploadFile) {
        photo_url = await uploadPhoto(uploadFile, user_id, t)
      } else {
        // No file to upload: photoPreview is either null (removed), an
        // unchanged existing photo_url, or a freshly pasted external link.
        photo_url = photoPreview
      }

      // Each variant may carry its own photo, uploaded (or kept as a pasted
      // link) the same way as the recipe's own photo.
      const finalVariants = []
      for (const variant of variants) {
        const { photoFile: variantFile, ...rest } = variant
        finalVariants.push({
          ...rest,
          photo_url: variantFile ? await uploadPhoto(variantFile, user_id, t, `-variant-${variant.id}`) : rest.photo_url,
        })
      }

      const payload = {
        user_id,
        title: title.trim(),
        tagline: tagline.trim() || null,
        category: category.trim() || null,
        subcategory: subcategory.trim() || null,
        servings: servings ? parseInt(servings, 10) : null,
        total_minutes: totalMinutes ? parseInt(totalMinutes, 10) : null,
        ingredients: savedIngredients
          .map(g => ({ ...g, items: g.items.filter(item => item.name.trim().length > 0) }))
          .filter(g => g.items.length > 0),
        steps: savedSteps
          .map(g => ({ ...g, items: g.items.filter(item => item.content.trim().length > 0) }))
          .filter(g => g.items.length > 0),
        variants: finalVariants,
        notes: notes.trim() || null,
        ...(initialRecipe?.source ? { source: initialRecipe.source } : {}),
        tags,
        photo_url,
        fridge_storage: fridgeStorage.trim() || null,
        freezer_friendly: freezerFriendly,
        reheat_instructions: reheatInstructions.trim() || null,
        prep_ahead: prepAhead.trim() || null,
      }

      let data, saveError
      if (isEditing) {
        ;({ data, error: saveError } = await supabase
          .from('recipes')
          // updated_at only defaults on insert, so without this an edited recipe
          // keeps its original timestamp forever.
          .update({ ...payload, updated_at: new Date().toISOString() })
          .eq('id', existingRecipe.id)
          .select()
          .single())
      } else {
        ;({ data, error: saveError } = savedRecipe.current
          ? await supabase.from('recipes').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', savedRecipe.current.id).select().single()
          : await supabase.from('recipes').insert(payload).select().single())
      }
      if (saveError) throw saveError
      if (!isEditing) {
        savedRecipe.current = data
        if (collectionId) {
          const { error: linkError } = await supabase.from('collection_recipes')
            .upsert({ collection_id: collectionId, recipe_id: data.id }, { onConflict: 'collection_id,recipe_id', ignoreDuplicates: true })
          if (linkError) throw new Error(nl ? 'Het recept is opgeslagen, maar koppelen aan de collectie is niet gelukt. Probeer opnieuw.' : 'The recipe was saved, but linking the collection failed. Try again.')
        }
      }
      haptic('save')
      onSaved?.(data)
    } catch (err) {
      setError(err.message || 'Something went wrong saving the recipe.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={isEditing ? 'recipe-wizard' : 'recipe-editor recipe-wizard'} style={isEditing ? { minHeight: '100dvh', background: 'var(--parchment)', display: 'flex', flexDirection: 'column' } : undefined}>
      {isEditing ? <WizardHeader stepIndex={stepIndex} total={STEPS.length} onClose={onClose} onBack={stepIndex > 0 ? goBack : null} isEditing onJump={setStepIndex} /> : (
        <header className="recipe-editor__header">
          <button type="button" className="recipe-editor__close" onClick={() => leave(onClose)}>{t('wizard.close')}</button>
          <h1>{nl ? 'Recept toevoegen' : 'Add recipe'}</h1>
        </header>
      )}

      <div className={isEditing ? undefined : 'recipe-editor__body'} onChangeCapture={() => setDirty(true)} style={isEditing ? { flex: 1, overflowY: 'auto', padding: '20px 20px 100px' } : undefined}>
        {isEditing && step === 'title' && (
          <TitleStep title={title} setTitle={setTitle} tagline={tagline} setTagline={setTagline} />
        )}
        {!isEditing && <>
          {onSwitchToImport && <div className="recipe-editor__switch">
            <button type="button" aria-pressed="true" onClick={() => document.getElementById('new-recipe-name')?.focus()}>{nl ? 'Zelf schrijven' : 'Write it'}</button>
            <button type="button" onClick={() => leave(onSwitchToImport)}>{nl ? 'Importeren via link' : 'Import from link'}</button>
          </div>}
          <div className="recipe-editor__tabs" role="tablist" aria-label={nl ? 'Receptonderdelen' : 'Recipe sections'}>
            {(nl ? ['Recept', 'Ingrediënten', 'Bereiding', 'Overig'] : ['Recipe', 'Ingredients', 'Method', 'Other']).map((label, index) => (
              <button type="button" role="tab" id={'editor-tab-' + index} aria-selected={activeTab === index}
                aria-controls={'editor-panel-' + index} key={label} onClick={() => setActiveTab(index)}>{label}</button>
            ))}
          </div>
          <div className="recipe-editor__binder">
          <section id="editor-panel-0" role="tabpanel" aria-labelledby="editor-tab-0" hidden={activeTab !== 0}>
          <label>{nl ? 'Naam van het recept' : 'Recipe name'}
            <input id="new-recipe-name" value={title} onChange={event => setTitle(event.target.value)} placeholder={nl ? 'Bijv. noedels met misoboter' : 'e.g. Miso butter noodles'} />
          </label>
          <RecipeEditorPhoto title={title} src={photoPreview} nl={nl} onCrop={setCrop}
            onFile={file => { setCrop(null); setDirty(true); handlePhotoChange(file) }}
            onUrl={url => { setCrop(null); setDirty(true); handlePhotoUrlPaste(url) }} />
          <div className="recipe-editor__meta">
            <label>{nl ? 'Collectie' : 'Collection'}
              <select value={collectionId} onChange={event => setCollectionId(event.target.value)}>
                <option value="">{nl ? 'Geen collectie' : 'No collection'}</option>
                {collections.map(collection => <option value={collection.id} key={collection.id}>{collection.name}</option>)}
              </select>
            </label>
            <div className="recipe-editor__meta-row"><span>{nl ? 'Categorie' : 'Category'}</span>
              <PickOrNew value={category} onChange={value => { setDirty(true); setCategory(value); setSubcategory('') }}
                options={existingCategories} placeholder={nl ? 'Kies een categorie' : 'Choose a category'} />
            </div>
            {category && <div className="recipe-editor__meta-row"><span>{nl ? 'Subcategorie' : 'Subcategory'}</span>
              <PickOrNew value={subcategory} onChange={value => { setDirty(true); setSubcategory(value) }}
                options={existingSubcategories[category] || []} placeholder={nl ? 'Optioneel' : 'Optional'} />
            </div>}
            <label>{nl ? 'Minuten' : 'Minutes'}<span><input type="number" min="1" value={totalMinutes}
              onChange={event => setTotalMinutes(event.target.value)} /><small>min</small></span></label>
            <label>{nl ? 'Porties' : 'Servings'}<span><input type="number" min="1" value={servings}
              onChange={event => setServings(event.target.value)} /><small>{nl ? 'porties' : Number(servings) === 1 ? 'serving' : 'servings'}</small></span></label>
          </div>
          </section>
          <section id="editor-panel-1" role="tabpanel" aria-labelledby="editor-tab-1" hidden={activeTab !== 1}>
          <h2>{nl ? 'Ingrediënten' : 'Ingredients'}</h2>
          <p>{nl ? 'Plak of schrijf één ingrediënt per regel.' : 'Paste or write one ingredient per line.'}</p>
          <textarea value={ingredientPaste} onChange={event => setIngredientPaste(event.target.value)} rows={3}
            aria-label={nl ? 'Ingrediënten' : 'Ingredients'} placeholder={'200 g noodles\n1 tbsp miso'} />
          {manualGroups.map(group => <fieldset key={group.id}>
            <legend>{nl ? 'Ingrediëntengroep' : 'Ingredient group'}</legend>
            <label>{nl ? 'Groepsnaam' : 'Group name'}<input value={group.name} onChange={event => changeGroup(group.id, { name: event.target.value })} /></label>
            <label>{nl ? 'Ingrediënten' : 'Ingredients'}<textarea rows={2} value={group.text} onChange={event => changeGroup(group.id, { text: event.target.value })} /></label>
            <button type="button" className="recipe-editor__quiet" onClick={() => setManualGroups(current => current.filter(item => item.id !== group.id))}>{nl ? 'Verwijderen' : 'Remove'}</button>
          </fieldset>)}
          <button type="button" className="recipe-editor__quiet" onClick={() => setManualGroups(current => [...current, { id: crypto.randomUUID(), name: '', text: '' }])}>
            <span className="recipe-editor__plus" aria-hidden="true">+</span> {nl ? 'Ingrediëntengroep toevoegen' : 'Add ingredient group'}
          </button>
          <p className="recipe-editor__hint">{nl ? 'Optioneel. Maak een aparte lijst voor bijvoorbeeld een saus of topping.' : 'Optional. Add a separate list for a sauce, topping, or another part of the recipe.'}</p>
          </section>
          <section id="editor-panel-2" role="tabpanel" aria-labelledby="editor-tab-2" hidden={activeTab !== 2}>
          <h2>{nl ? 'Bereiding' : 'Method'}</h2>
          <p>{nl ? 'Plak of schrijf één stap per regel.' : 'Write or paste one step per line.'}</p>
          <textarea value={method} onChange={event => setMethod(event.target.value)} rows={3}
            aria-label={nl ? 'Bereiding' : 'Method'} placeholder={nl ? 'Kook de noedels.' : 'Cook the noodles.'} />
          </section>
          </div>
        </>}
        {isEditing && step === 'ingredients' && (
          <IngredientsStep
            groups={ingredientGroups} setGroups={setIngredientGroups}
            paste={ingredientPaste} setPaste={setIngredientPaste}
            showGrouping={showIngredientGrouping} setShowGrouping={setShowIngredientGrouping}
            existingGroups={existingGroups}
          />
        )}
        {isEditing && step === 'steps' && (
          <StepsStep groups={stepGroups} setGroups={setStepGroups} paste={stepPaste} setPaste={setStepPaste} />
        )}
        {(!isEditing || step === 'extras' || step === 'variant') && <section id={isEditing ? undefined : 'editor-panel-3'}
          className={isEditing ? undefined : 'recipe-editor__other'} role={isEditing ? undefined : 'tabpanel'}
          aria-labelledby={isEditing ? undefined : 'editor-tab-3'} hidden={!isEditing && activeTab !== 3}>
          {!isEditing && <h2>{nl ? 'Notities en bewaren' : 'Notes & storage'}</h2>}
          {(!isEditing || step === 'extras') && <ExtrasStep section={isEditing ? 'all' : 'storage'}
            title={title}
            servings={servings} setServings={setServings}
            totalMinutes={totalMinutes} setTotalMinutes={setTotalMinutes}
            category={category} setCategory={cat => { setCategory(cat); setSubcategory('') }}
            subcategory={subcategory} setSubcategory={setSubcategory}
            existingCategories={existingCategories}
            existingSubcategories={existingSubcategories}
            photoPreview={photoPreview} onPhotoChange={handlePhotoChange} onPhotoUrlPaste={handlePhotoUrlPaste}
            notes={notes} setNotes={setNotes}
            tags={tags} setTags={setTags} existingTags={existingTags}
            fridgeStorage={fridgeStorage} setFridgeStorage={setFridgeStorage}
            freezerFriendly={freezerFriendly} setFreezerFriendly={setFreezerFriendly}
            reheatInstructions={reheatInstructions} setReheatInstructions={setReheatInstructions}
            prepAhead={prepAhead} setPrepAhead={setPrepAhead}
          />}
        {(!isEditing || step === 'variant') && <>
          <VariantStep
            variantLabel={variantLabel} setVariantLabel={setVariantLabel}
            groups={variantIngredientGroups} setGroups={setVariantIngredientGroups}
            paste={variantIngredientPaste} setPaste={setVariantIngredientPaste}
            stepGroups={variantStepGroups} setStepGroups={setVariantStepGroups}
            stepPaste={variantStepPaste} setStepPaste={setVariantStepPaste}
            savedVariants={variants}
            onAddVariant={addCurrentVariant}
            onRemoveVariant={removeVariant}
            editingVariantId={editingVariantId}
            onEditVariant={startEditingVariant}
            onCancelEdit={resetVariantForm}
            recipeTitle={title}
            photoPreview={variantPhotoPreview}
            onPhotoChange={handleVariantPhotoChange}
            onPhotoUrlPaste={handleVariantPhotoUrlPaste}
          />
        </>}
        </section>}

      </div>

      <WizardFooter
        error={error}
        canGoNext={isEditing ? canProceed(step, { title, ingredientGroups, stepGroups }) : canSaveNew}
        onNext={!isEditing || stepIndex === STEPS.length - 1 ? handleSave : goNext}
        saving={saving}
        isLast={!isEditing || stepIndex === STEPS.length - 1}
        isEditing={isEditing}
      />
      {!isEditing && <dialog ref={confirmation} className="recipe-editor__dialog" onClose={() => {
        if (confirmation.current.returnValue === 'discard') pendingAction.current?.()
        pendingAction.current = null
      }}>
        <h2>{nl ? 'Wijzigingen weggooien?' : 'Discard changes?'}</h2>
        <form method="dialog" className="recipe-editor__switch">
          <button value="keep">{nl ? 'Verder schrijven' : 'Keep editing'}</button>
          <button value="discard">{nl ? 'Weggooien' : 'Discard changes'}</button>
        </form>
      </dialog>}
    </div>
  )
}

function canProceed(step, { title, ingredientGroups, stepGroups }) {
  if (step === 'title') return title.trim().length > 0
  if (step === 'ingredients') return ingredientGroups.some(g => g.items.some(item => item.name.trim().length > 0))
  if (step === 'steps') return stepGroups.some(g => g.items.some(item => item.content.trim().length > 0))
  if (step === 'variant') return true // adding variants is optional and self-contained via its own button
  return true
}

function WizardHeader({ stepIndex, total, onClose, onBack, isEditing, onJump }) {
  const { t } = useT()
  const labels = t('wizard.steps')
  return (
    <div style={{ padding: '12px 20px 10px', borderBottom: '1px solid var(--line)', background: 'var(--card)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        {onBack
          ? <button onClick={onBack} style={navBtnStyle}>{t('wizard.back')}</button>
          : <div style={{ width: 50 }} />}
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--charcoal-soft)' }}>
          {isEditing ? t('wizard.editing').replace(' — ', '') : `${stepIndex + 1} / ${total}`}
        </div>
        <button onClick={onClose} style={{ ...navBtnStyle, textAlign: 'right' }}>{t('wizard.close')}</button>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, paddingBottom: 1 }}>
        {labels.map((label, i) => {
          const isActive = i === stepIndex
          const canJump = isEditing || i <= stepIndex
          return (
            <button
              key={i}
              aria-current={isActive ? 'step' : undefined}
              disabled={!canJump}
              onClick={() => onJump(i)}
              style={{
                minHeight: 36, padding: '5px 9px', borderRadius: 6, maxWidth: '100%',
                border: isActive ? '1.5px solid var(--tomato)' : '1.5px solid var(--line)',
                background: isActive ? 'var(--tomato-deep)' : 'transparent',
                color: isActive ? 'var(--card)' : canJump ? 'var(--charcoal)' : 'var(--charcoal-soft)',
                fontFamily: 'var(--font-mono)', fontSize: '0.6875rem', fontWeight: 700,
                cursor: canJump ? 'pointer' : 'default',
                opacity: canJump ? 1 : 0.35,
                overflowWrap: 'anywhere',
              }}
            >
              {label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const navBtnStyle = {
  background: 'none', border: 'none', cursor: 'pointer', color: 'var(--tomato-deep)',
  fontFamily: 'var(--font-body)', fontSize: '0.875rem', fontWeight: 600, minWidth: 50, minHeight: 44, textAlign: 'left',
}

function WizardFooter({ error, canGoNext, onNext, saving, isLast, isEditing }) {
  const { t } = useT()
  return (
    <div style={{
      position: 'sticky', bottom: 0, padding: '14px var(--recipe-editor-gutter, 20px)', background: 'var(--card)',
      borderTop: '1px solid var(--line)',
    }}>
      {error && <p role="alert" style={{ margin: '0 0 8px', color: 'var(--tomato-deep)', overflowWrap: 'anywhere' }}>{error}</p>}
      <button
        onClick={onNext}
        disabled={!canGoNext || saving}
        style={{
          width: '100%', padding: '13px 0', borderRadius: 10, border: 'none',
          background: 'var(--tomato-deep)', color: 'var(--card)', fontFamily: 'var(--font-body)',
          fontWeight: 700, fontSize: '0.9375rem', cursor: canGoNext && !saving ? 'pointer' : 'default',
          opacity: canGoNext && !saving ? 1 : 0.5,
        }}
      >
        {saving ? t('wizard.saving') : isLast ? (isEditing ? t('wizard.saveChanges') : t('wizard.saveRecipe')) : t('wizard.continue')}
      </button>
    </div>
  )
}
