// Reads one or more filled-in recipe templates, previews them, skips duplicates
// and saves the rest.

import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useT } from '../lib/i18n'
import { hasLocalPhotos, markTemplateDuplicates, parseRecipeTemplate, saveTemplateRecipes } from '../lib/recipeTemplate'
import { readRecipeZip, ZIP_MAX_BYTES } from '../lib/recipeZip'
import template from '../../docs/recipe-template.txt?raw'

// `initialText` arrives filled in (from the website import) and is previewed
// straight away; mount with a new `key` for each new text.
export default function TemplateImportCard({ existingRecipes, onImported, onReview, initialText = '' }) {
  const { t, lang } = useT()
  const nl = lang === 'nl'
  const [initial] = useState(() => {
    if (!initialText) return null
    try { return parseRecipeTemplate(initialText) } catch { return null }
  })
  const [parsed, setParsed] = useState(initial)
  const [selected, setSelected] = useState(() => new Set(
    initial ? markTemplateDuplicates(initial.recipes, existingRecipes).filter(e => !e.duplicate).map(e => e.recipe.id) : []
  ))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [pasted, setPasted] = useState(initialText)
  // Pictures that came inside a .zip: their paths, and temporary links for the preview.
  const [photoFiles, setPhotoFiles] = useState(null)
  const [zipName, setZipName] = useState('')
  const [previews, setPreviews] = useState(() => new Map())
  const previewsRef = useRef(previews)
  useEffect(() => () => previewsRef.current.forEach(url => URL.revokeObjectURL(url)), [])
  const applyPhotoFiles = files => {
    previewsRef.current.forEach(url => URL.revokeObjectURL(url))
    previewsRef.current = new Map([...(files || [])].map(([path, file]) => [path, URL.createObjectURL(file)]))
    setPreviews(previewsRef.current); setPhotoFiles(files)
  }
  const input = useRef(null)
  const lock = useRef(false)
  const entries = parsed ? markTemplateDuplicates(parsed.recipes, existingRecipes) : []

  const download = () => {
    const url = URL.createObjectURL(new Blob([template], { type: 'text/plain;charset=utf-8' }))
    const a = document.createElement('a'); a.href = url; a.download = 'recipe-template.txt'; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const readFile = async file => {
    if (!file || lock.current) return
    lock.current = true; setBusy(true); setParsed(null); setError(''); setMessage('')
    try {
      const isZip = /\.zip$/i.test(file.name || '')
      let text, files = null
      if (isZip) {
        if (file.size > ZIP_MAX_BYTES) throw new Error(nl ? 'Gebruik een zip kleiner dan 40 MB.' : 'Use a zip smaller than 40 MB.')
        const zip = await readRecipeZip(file)
        text = zip.text; files = zip.files
      } else {
        if (file.size > 500000) throw new Error(t('inline.use_a_file_smaller_than'))
        text = await file.text()
      }
      applyPhotoFiles(files); setZipName(isZip ? file.name : '')
      const result = parseRecipeTemplate(text, { files })
      setParsed(result)
      setSelected(new Set(markTemplateDuplicates(result.recipes, existingRecipes).filter(e => !e.duplicate).map(e => e.recipe.id)))
    } catch (err) { setError(err.message) }
    finally { lock.current = false; setBusy(false); if (input.current) input.current.value = '' }
  }
  const save = async () => {
    if (lock.current || !parsed || parsed.errors.length || !selected.size) return
    lock.current = true; setBusy(true); setError('')
    try {
      const count = await saveTemplateRecipes(supabase, parsed.recipes.filter(r => selected.has(r.id)), photoFiles)
      setParsed(null); setSelected(new Set()); applyPhotoFiles(null); setZipName('')
      setMessage(nl ? `${count} recepten toegevoegd.` : `${count} recipes added.`)
      try { await onImported?.() } catch { setMessage(t('inline.saved_refresh_the_page_to')) }
    } catch (err) { setError(err.message) }
    finally { lock.current = false; setBusy(false) }
  }

  return (
    <div style={cardStyle} aria-labelledby="template-import-title">
      <div id="template-import-title" style={rowLabelStyle}>{t('inline.import_recipes_from_a_template')}</div>
      <div style={hintStyle}>{t('inline.download_the_template_fill_it')}</div>
      <div style={hintStyle}>{t('inline.keep_the_english_field_labels')}</div>
      <div style={hintStyle}>{t('inline.zip_import_hint')}</div>

      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        <button type="button" onClick={download} style={{ ...secondaryBtnStyle, flex: 1 }}>
          {t('inline.download_template')}
        </button>
        <label style={{ ...secondaryBtnStyle, flex: 1, display: 'grid', placeItems: 'center', position: 'relative', overflow: 'hidden' }}>
          {t('inline.choose_file_zip_txt')}
          <input
            ref={input} type="file" accept=".zip,application/zip,.txt,text/plain" disabled={busy}
            onChange={e => readFile(e.target.files[0])}
            style={{ position: 'absolute', inset: 0, opacity: 0, cursor: busy ? 'default' : 'pointer' }}
          />
        </label>
      </div>

      {zipName && parsed && (
        <div style={{ ...hintStyle, marginTop: 8 }}>
          {zipName} · {nl ? `${parsed.recipes.length} recepten · ${photoFiles?.size || 0} foto's` : `${parsed.recipes.length} recipes · ${photoFiles?.size || 0} photos`}
        </div>
      )}

      <label style={{ ...hintStyle, display: 'block', marginTop: 12 }}>
        {t('inline.or_paste_the_completed_recipe')}
        <textarea value={pasted} onChange={e => { setPasted(e.target.value); setParsed(null); setError(''); setMessage('') }} disabled={busy} maxLength={500000}
          rows={8} style={{ width: '100%', boxSizing: 'border-box', marginTop: 6 }} />
      </label>
      <button type="button" disabled={busy || !pasted.trim()} onClick={() => readFile(new Blob([pasted]))} style={secondaryBtnStyle}>
        {t('inline.preview_pasted_recipe')}
      </button>

      {error && <div role="alert" style={errorTextStyle}>{error}</div>}
      {message && <div role="status" style={doneStyle}>{message}</div>}

      {!!parsed?.errors.length && (
        <div role="alert" style={{ marginTop: 12, padding: '10px 12px', borderRadius: 8, background: 'var(--parchment-dim)', border: '1px solid var(--tomato)' }}>
          <div style={{ fontFamily: 'var(--font-body)', fontSize: 12.5, color: 'var(--tomato-deep)', fontWeight: 600, marginBottom: 4 }}>
            {t('inline.fix_these_lines_and_upload')}
          </div>
          <ul style={{ margin: 0, paddingLeft: 18, fontFamily: 'var(--font-mono)', fontSize: 11.5, color: 'var(--tomato-deep)', lineHeight: 1.6 }}>
            {parsed.errors.map((e, i) => <li key={i}>{e}</li>)}
          </ul>
        </div>
      )}

      {parsed && !parsed.errors.length && (
        <div style={{ marginTop: 12, border: '1px solid var(--line)', borderRadius: 10, padding: 12 }}>
          <div style={hintStyle0}>
            {t('inline.possible_duplicates_are_unchecked_select')}
          </div>

          {onReview && entries.length === 1 && !hasLocalPhotos(entries[0].recipe) && <button type="button" disabled={busy || !selected.has(entries[0].recipe.id)}
            onClick={() => onReview(entries[0].recipe)} style={secondaryBtnStyle}>
            {t('inline.review_in_recipe_editor')}
          </button>}
          {entries.map(({ recipe: r, duplicate }) => (
            <article key={r.id} style={{ borderTop: '1px solid var(--line)', padding: '10px 0' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--charcoal)', cursor: 'pointer' }}>
                <input
                  type="checkbox" disabled={busy} checked={selected.has(r.id)}
                  onChange={e => setSelected(prev => {
                    const next = new Set(prev); if (e.target.checked) next.add(r.id); else next.delete(r.id); return next
                  })}
                />
                {r.title}
                {duplicate && <strong style={{ color: 'var(--tomato-deep)', fontWeight: 700 }}> · {t('inline.possible_duplicate')}</strong>}
              </label>
              <details style={{ marginTop: 4 }}>
                <summary style={summaryStyle}>{t('inline.preview_recipe')}</summary>
                <div style={{ marginTop: 8, paddingLeft: 4 }}>
                  {(r.photo_url || previews.get(r.photo_file)) && (
                    <img src={r.photo_url || previews.get(r.photo_file)} alt="" loading="lazy" referrerPolicy="no-referrer" onError={e => { e.currentTarget.style.display = 'none' }}
                      style={{ display: 'block', width: '100%', maxWidth: 260, maxHeight: 160, objectFit: 'cover', borderRadius: 9, marginBottom: 8 }} />
                  )}
                  <div style={hintStyle0}>
                    {[r.tagline, r.servings && `${r.servings} ${t('inline.servings_2')}`, r.total_minutes && `${r.total_minutes} min`, r.category, r.subcategory, ...r.tags].filter(Boolean).join(' · ')}
                  </div>
                  {r.ingredients.map((g, i) => (
                    <div key={i} style={{ marginTop: 8 }}>
                      {g.group && <div style={groupTitleStyle}>{g.group}</div>}
                      <ul style={listStyle}>{g.items.map(item => <li key={item.id}>{[item.amount, item.unit, item.name, item.note].filter(v => v != null).join(' ')}</li>)}</ul>
                    </div>
                  ))}
                  {r.steps.map((g, i) => (
                    <div key={i} style={{ marginTop: 8 }}>
                      {g.group && <div style={groupTitleStyle}>{g.group}</div>}
                      <ol style={listStyle}>{g.items.map(item => <li key={item.id}>{item.content}{item.image_url || item.image_file ? ' 📷' : ''}</li>)}</ol>
                    </div>
                  ))}
                  {r.notes && <div style={{ ...noteStyle, whiteSpace: 'pre-wrap' }}>{r.notes}</div>}
                  {(r.fridge_storage || r.freezer_friendly !== null || r.reheat_instructions || r.prep_ahead) && (
                    <div style={{ ...hintStyle0, marginTop: 8 }}>
                      {[
                        r.fridge_storage,
                        r.freezer_friendly === true ? (t('inline.freezes_yes')) : r.freezer_friendly === false ? (t('inline.freezes_no')) : null,
                        r.reheat_instructions,
                        r.prep_ahead,
                      ].filter(Boolean).join(' · ')}
                    </div>
                  )}
                  {r.source && <div style={hintStyle0}>{r.source}</div>}
                </div>
              </details>
            </article>
          ))}

          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button type="button" disabled={busy} onClick={() => { setParsed(null); setError('') }} style={{ ...secondaryBtnStyle, flex: 1 }}>
              {t('inline.cancel')}
            </button>
            <button
              type="button" disabled={busy || !selected.size} onClick={save}
              style={{
                flex: 2, padding: '11px 0', borderRadius: 9, border: 'none',
                background: 'var(--tomato)', color: '#fffdf9', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 14,
                cursor: busy || !selected.size ? 'default' : 'pointer', opacity: busy || !selected.size ? 0.5 : 1,
              }}
            >{busy ? (t('inline.saving')) : `${t('inline.import')} (${selected.size})`}</button>
          </div>
        </div>
      )}
    </div>
  )
}

const cardStyle = {
  background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 11, padding: '10px 14px', marginBottom: 12,
}
const rowLabelStyle = { fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 14, color: 'var(--charcoal)', marginBottom: 8 }
const hintStyle = { fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--charcoal-soft)', marginTop: 4 }
const hintStyle0 = { ...hintStyle, marginTop: 0 }
const secondaryBtnStyle = {
  minHeight: 29, padding: '5px 12px', borderRadius: 7, border: '1px solid var(--tomato)',
  background: 'none', color: 'var(--tomato-deep)', fontFamily: 'var(--font-body)',
  fontWeight: 700, fontSize: 14, cursor: 'pointer', textAlign: 'center',
}
const errorTextStyle = { fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--tomato-deep)', marginTop: 8 }
const doneStyle = { marginTop: 10, padding: '10px 12px', borderRadius: 8, background: 'var(--sage-light)', fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--charcoal)' }
const summaryStyle = { fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color: 'var(--tomato-deep)', cursor: 'pointer' }
const groupTitleStyle = { fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 600, color: 'var(--tomato-deep)', marginBottom: 3 }
const listStyle = { margin: 0, paddingLeft: 18, fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--charcoal)', lineHeight: 1.5 }
const noteStyle = { marginTop: 8, fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--charcoal)', lineHeight: 1.5 }
