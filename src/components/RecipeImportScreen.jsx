// Import screen: three ways in, from easiest to most manual.
// 1. A recipe website: the app reads the recipe data most sites publish
//    (api/recipe-from-link.js) and shows it in the preview below. No AI.
// 2. Anything else (videos, Instagram, Pinterest): a prompt for the person's own
//    AI chatbot, opened in ChatGPT or Claude with the prompt already filled in;
//    they paste the answer back into the box below.
// 3. Paste or upload a filled-in template (TemplateImportCard), which is also
//    where 1 and 2 end up, so every recipe is previewed before it is saved.

import { useState } from 'react'
import { useT } from '../lib/i18n'
import { recipeImportPrompt } from '../lib/recipeImportPrompt'
import template from '../../docs/recipe-template.txt?raw'
import TemplateImportCard from './TemplateImportCard'

export default function RecipeImportScreen({ recipes, onImported, onReview, onClose }) {
  const { t, lang } = useT()
  const nl = lang === 'nl'
  const [source, setSource] = useState('')
  const [fetching, setFetching] = useState(false)
  const [fetchNote, setFetchNote] = useState(null) // { ok, text }
  const [fetched, setFetched] = useState(null) // { template, key }
  const [prompt, setPrompt] = useState('')
  const [links, setLinks] = useState('')
  const [status, setStatus] = useState('')

  const resetPrompt = () => { setPrompt(''); setStatus('') }
  const resetFor = value => { setSource(value); resetPrompt(); setFetchNote(null) }

  const fetchMessages = {
    'bad-url': t('inline.that_doesn_t_look_like'),
    'no-recipe': t('inline.that_page_has_no_recipe'),
    unreachable: t('inline.the_website_couldn_t_be'),
  }

  const fromWebsite = async () => {
    setFetching(true); setFetchNote(null); setFetched(null); setPrompt(''); setStatus('')
    try {
      const res = await fetch(`/api/recipe-from-link?url=${encodeURIComponent(source.trim())}`)
      const body = await res.json().catch(() => ({}))
      if (res.ok && body.template) {
        setFetched({ template: body.template, key: Date.now() })
        setFetchNote({ ok: true, text: nl
          ? `Gevonden: ${body.title} (${body.ingredientCount} ingrediënten, ${body.stepCount} stappen${body.hasPhoto ? ', met foto' : ''}${body.stepPhotoCount ? `, ${body.stepPhotoCount} stapfoto’s` : ''}). Controleer het hieronder en importeer.`
          : `Found: ${body.title} (${body.ingredientCount} ingredients, ${body.stepCount} steps${body.hasPhoto ? ', with photo' : ''}${body.stepPhotoCount ? `, ${body.stepPhotoCount} step photos` : ''}). Check it below, then import.` })
      } else setFetchNote({ ok: false, text: fetchMessages[body.error] || fetchMessages.unreachable })
    } catch { setFetchNote({ ok: false, text: fetchMessages.unreachable }) }
    finally { setFetching(false) }
  }

  const preparePrompt = async () => {
    try {
      // The link at the top counts when no list of links was typed here.
      const text = recipeImportPrompt(links.trim() || source, template)
      setPrompt(text)
      try {
        await navigator.clipboard.writeText(text)
        setStatus(t('inline.prompt_copied'))
      } catch { setStatus('') }
    } catch (error) { setStatus(error.message) }
  }

  return <main style={{ maxWidth: 720, margin: '0 auto', padding: '16px 16px 60px', boxSizing: 'border-box' }}>
    <button type="button" onClick={onClose} style={linkBtnStyle}>‹ {t('inline.back')}</button>
    <h1 style={titleStyle}>{t('inline.import_recipe')}</h1>
    <p style={introStyle}>{t('inline.don_t_feel_like_typing')}</p>

    <label style={labelStyle}>{t('inline.link_to_the_recipe')}
      <input type="url" value={source} onChange={e => resetFor(e.target.value)} placeholder="https://…" style={inputStyle} />
    </label>

    <section style={cardStyle}>
      <h2 style={h2Style}>{t('inline._1_from_a_recipe_website')}</h2>
      <p style={hintStyle}>{t('inline.works_with_most_recipe_websites')}</p>
      <button type="button" onClick={fromWebsite} disabled={!source.trim() || fetching} style={primaryBtnStyle(!source.trim() || fetching)}>
        {fetching ? (t('inline.getting_recipe')) : (t('inline.get_recipe'))}
      </button>
      {fetchNote && <p role="status" style={{ ...noteStyle, color: fetchNote.ok ? 'var(--charcoal)' : 'var(--tomato-deep)', background: fetchNote.ok ? 'var(--sage-light)' : 'var(--parchment-dim)' }}>{fetchNote.text}</p>}
    </section>

    <section style={cardStyle}>
      <h2 style={h2Style}>{t('inline._2_from_a_video_instagram')}</h2>
      <p style={hintStyle}>{t('inline.let_your_own_ai_chatbot')}</p>
      <label style={labelStyle}>{t('inline.links_one_per_line')}
        <textarea rows={4} value={links} onChange={e => { setLinks(e.target.value); resetPrompt() }} placeholder={'https://…\nhttps://…'} style={{ ...inputStyle, fontSize: 13, resize: 'vertical' }} />
      </label>
      <button type="button" onClick={preparePrompt} style={secondaryBtnStyle}>{t('inline.create_prompt')}</button>
      {!prompt && status && <p role="status" style={{ ...hintStyle, color: 'var(--tomato-deep)' }}>{status}</p>}
      {prompt && <>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
          <a href={`https://chatgpt.com/?q=${encodeURIComponent(prompt)}`} target="_blank" rel="noopener noreferrer" style={secondaryBtnStyle}>{t('inline.open_in_chatgpt')}</a>
          <a href={`https://claude.ai/new?q=${encodeURIComponent(prompt)}`} target="_blank" rel="noopener noreferrer" style={secondaryBtnStyle}>{t('inline.open_in_claude')}</a>
        </div>
        <p role="status" style={hintStyle}>{status ? `${status} ` : ''}{t('inline.if_the_prompt_isn_t')}</p>
        <details open={!status}><summary style={summaryStyle}>{t('inline.show_prompt')}</summary>
          <textarea readOnly value={prompt} rows={7} style={{ ...inputStyle, marginTop: 6 }} />
        </details>
      </>}
    </section>

    <TemplateImportCard key={fetched?.key || 'manual'} initialText={fetched?.template || ''} existingRecipes={recipes} onImported={onImported} onReview={onReview} />
  </main>
}

const titleStyle = { fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 600, color: 'var(--tomato-deep)', margin: '10px 0 6px' }
const introStyle = { fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--charcoal)', lineHeight: 1.5, margin: '0 0 14px' }
const labelStyle = { display: 'block', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--charcoal-soft)', marginBottom: 12 }
const inputStyle = { width: '100%', boxSizing: 'border-box', marginTop: 6, padding: '11px 13px', borderRadius: 9, border: '1px solid var(--line)', background: 'var(--card)', color: 'var(--charcoal)', fontFamily: 'var(--font-body)', fontSize: 15 }
const cardStyle = { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 11, padding: '12px 14px', marginBottom: 12 }
const h2Style = { fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 600, color: 'var(--charcoal)', margin: '0 0 6px' }
const hintStyle = { fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--charcoal-soft)', lineHeight: 1.5, margin: '4px 0 10px' }
const noteStyle = { fontFamily: 'var(--font-body)', fontSize: 13, lineHeight: 1.45, padding: '9px 11px', borderRadius: 8, margin: '10px 0 0' }
const summaryStyle = { fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color: 'var(--tomato-deep)', cursor: 'pointer' }
const linkBtnStyle = { background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--tomato-deep)' }
const secondaryBtnStyle = {
  display: 'inline-block', minHeight: 29, padding: '6px 12px', borderRadius: 7, border: '1px solid var(--tomato)', boxSizing: 'border-box',
  background: 'none', color: 'var(--tomato-deep)', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 14, cursor: 'pointer', textDecoration: 'none',
}
const primaryBtnStyle = disabled => ({
  width: '100%', padding: '11px 0', borderRadius: 9, border: 'none', background: 'var(--tomato)', color: '#fffdf9',
  fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 14, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.5 : 1,
})
