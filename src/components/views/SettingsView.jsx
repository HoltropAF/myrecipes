// The Settings tab: language, theme, units, ingredient dictionary, backup and
// restore, PDF cookbook, and app/storage info.

import NotebookSettings from './NotebookSettings'
import HomeButtonIcon from '../HomeButtonIcon'
import { useMemo, useState, useEffect, useRef, useId } from 'react'
import { supabase, isOnDevice } from '../../lib/supabase'
import { exportFullBackup, exportCookbookPDF } from '../../lib/exportUtils'
import { parseBackup, summariseAgainst, importBackup, ImportError, IMPORT_TABLES } from '../../lib/importUtils'
import { loadDictionary, canEditDictionary, saveWordTags, addWord, removeWord } from '../../lib/dictionary'
import {
  formatBytes, readLocalStorageUsage, readCachedRecipeCount, readQuotaEstimate,
  clearLocalCaches, clearServiceWorkerCaches, readInstanceInfo,
} from '../../lib/storageInfo'
import { useT } from '../../lib/i18n'
import { useOnline } from '../../lib/useOnline'
import { ALLERGEN_LABELS } from '../../lib/recipeTags'
import './settings-view.css'
import { useBackLayer } from '../../lib/useBackLayer'
import { ALWAYS_STOCKED, getAlwaysStocked, saveAlwaysStocked } from '../../lib/aisles'
import TemplateImportCard from '../TemplateImportCard'
import FunSettings, { VersionTap, LogoButton } from '../FunSettings'
import BirthdayField from '../BirthdayField'
import DataOverview from '../DataOverview'
import ConfirmDialog from '../ConfirmDialog'
import { isSecretThemeUnlocked } from '../../lib/secrets'
import { releaseNotesFor } from '../../lib/releaseNotes'

// Sentinel key for recipes with no category, so they can be selected in the
// PDF filter alongside real category names.
const UNCATEGORIZED = '__uncategorized__'

// What Settings search looks through. Hand-maintained rather than derived,
// because the point is to match what someone would *call* the thing — people
// look for "dark mode", not "theme", and for "Dutch", not "language".
//
// `extra` holds those alternative words in both languages; it is never shown.
const SEARCH_INDEX = [
  { section: 'general',    key: 'settings.aboutLabel',           extra: 'about account email sign out uitloggen account' },
  { section: 'general',    key: 'settings.linksLabel',           extra: 'github wiki issues instagram links' },
  { section: 'appearance', key: 'settings.themeLabel',           extra: 'theme dark light auto donker licht thema night mode' },
  { section: 'recipes',    key: 'settings.measurementsLabel',    extra: 'units metric us cups grams eenheden maten gram' },
  { section: 'appearance', key: 'settings.homeIconLabel',        extra: 'home button icon compass cookbook startknop icoon kompas kookboek' },
  { section: 'recipes',    key: 'settings.searchBy',             extra: 'search ingredient title zoeken ingredient titel' },
  { section: 'recipes', key: 'settings.alwaysStocked', extra: 'pantry shopping staples always stocked voorraad boodschappen' },
  { section: 'tags',       key: 'settings.manageTags',           extra: 'tags labels recipe tags beheren' },
  { section: 'tags',       key: 'settings.manageAllergenTags',   extra: 'allergens allergy gluten dairy nuts allergenen lactose noten' },
  { section: 'backup',     key: 'settings.fullBackup',           extra: 'backup export json download reservekopie' },
  { section: 'backup',     key: 'settings.printableCookbook',    extra: 'pdf print cookbook printen kookboek' },
  { section: 'backup',     key: 'settings.importBackup',         extra: 'import restore merge replace herstellen importeren template sjabloon upload recipes' },
  { section: 'backup',     key: 'settings.storageLabel',         extra: 'storage cache space offline opslag ruimte wissen' },
  { section: 'appearance', key: 'fun.foundation.group',          extra: 'fun motion animations haptics vibration celebrations confetti seasonal snow reduce motion plezier beweging animaties trillingen feestjes sneeuw seizoen minder beweging' },
  { section: 'general',    key: 'settings.instanceLabel',        extra: 'instance version build supabase project versie' },
  { section: 'general',    key: 'settings.checkForUpdates',      extra: 'update upgrade new version bijwerken update versie nieuw' },
]

export default function SettingsView({
  userEmail, recipes = [], onRecipesChanged, notebookScope,
  theme, palette, unitSystem,
  recipeSearchMode, compactMode, homeIcon,
  language,
  onSavePreferences,
  updateReady = false,
  onApplyUpdate,
  onCheckUpdate,
}) {
  const { t } = useT()

  const SECTIONS = [
    { id: 'general',    label: t('settings.general') },
    { id: 'appearance', label: 'App' },
    { id: 'recipes',    label: t('settings.recipes') },
    { id: 'tags', label: t('settings.tags') },
    { id: 'backup',     label: 'Data' },
  ]

  const [activeSection, setActiveSectionState] = useState(() => {
    let saved = null
    try { saved = localStorage.getItem('settings-section') } catch { /* private mode */ }
    return SECTIONS.some(section => section.id === saved) ? saved : 'general'
  })
  const setActiveSection = id => {
    setActiveSectionState(id)
    try { localStorage.setItem('settings-section', id) } catch { /* private mode */ }
  }
  const [searchMatch, setSearchMatch] = useState(null)
  // The secret accent shows up in the Accent list once it has been found.
  const [secretUnlocked, setSecretUnlocked] = useState(isSecretThemeUnlocked)
  useEffect(() => {
    const onUnlock = () => setSecretUnlocked(true)
    window.addEventListener('mr-secret-unlocked', onUnlock)
    return () => window.removeEventListener('mr-secret-unlocked', onUnlock)
  }, [])
  const [tagsSubTab, setTagsSubTab] = useState('recipe')
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState(null)

  const saved = { theme, palette, unitSystem, recipeSearchMode, compactMode, homeIcon, language }
  const savedKey = JSON.stringify(saved)

  const [draft, setDraft] = useState(saved)
  const [draftBase, setDraftBase] = useState(savedKey)

  // The local mirror must restart whenever saved preferences change underneath
  // it — which happens after preferences finish loading and after an immediate
  // save resolves. Adjusted during render rather than in an
  // effect: an effect would let one frame paint with a stale draft first, and
  // React handles a set-state-during-render by re-running this component
  // immediately, before anything reaches the screen.
  if (savedKey !== draftBase) {
    setDraftBase(savedKey)
    setDraft(saved)
  }

  const patch = (key, value) => {
    const next = { ...draft, [key]: value }
    setDraft(next)
    void onSavePreferences(next)
  }

  const handleExportBackup = async () => {
    setExporting(true)
    setExportError(null)
    try {
      const { data: userData } = await supabase.auth.getUser()
      await exportFullBackup(supabase, userData?.user?.id)
    } catch {
      setExportError(t('settings.backupError'))
    } finally {
      setExporting(false)
    }
  }

  const [showPdfFilter, setShowPdfFilter] = useState(false)
  useBackLayer(showPdfFilter, () => setShowPdfFilter(false), 'pdf-filter')
  const handleExportPDF = () => setShowPdfFilter(true)

  return (
    <div className="settings-view main-page-stripes">
      <header className="settings-view__head">
        <h1>{t('settings.title')}</h1>
        <InstanceCard updateReady={updateReady} onApplyUpdate={onApplyUpdate} onCheckUpdate={onCheckUpdate} />
      </header>
      <div className="settings-view__binder">
        <nav className="settings-view__tabs" role="tablist" aria-label={t('settings.title')}>
          {SECTIONS.map(section => <button key={section.id} id={'settings-tab-' + section.id} type="button" role="tab" aria-controls="settings-panel" aria-selected={activeSection === section.id} onClick={() => { setSearchMatch(null); setActiveSection(section.id) }}>{section.label}</button>)}
        </nav>
        <div id="settings-panel" className="settings-view__body" role="tabpanel" aria-labelledby={'settings-tab-' + activeSection}>
        {activeSection === 'general' && (
          <div className="settings-general">
            <GeneralSection userEmail={userEmail} />
            <SettingsSearch sections={SECTIONS} onJump={(section, key) => { setSearchMatch(key); if (key === 'settings.manageAllergenTags') setTagsSubTab('allergen'); else if (key === 'settings.manageTags') setTagsSubTab('recipe'); setActiveSection(section) }} />
            <SettingsQuickLinks />
          </div>
        )}

        {activeSection === 'appearance' && (
          <div className="settings-app-form">
            <section className="settings-app-theme">
              <h2>{t('inline.theme')}</h2>
              <SegmentedControl variant="theme" label={t('inline.theme')} value={draft.theme} onChange={value => patch('theme', value)}
                options={['light', 'dark', 'auto'].map((value, index) => ({
                  value,
                  label: [t('settings.themeLight'), t('settings.themeDark'), t('settings.themeAuto')][index],
                  icon: <ThemeIcon value={value} />,
                }))} />
            </section>
            <SettingsPicker label="Accent" value={draft.palette || 'blush'} onChange={value => patch('palette', value)}
              options={secretUnlocked ? [...PALETTE_OPTIONS, truffleOption(t('fun.foundation.accentTruffle'))] : PALETTE_OPTIONS} />
            <SettingsPicker label={t('inline.language')} value={draft.language} onChange={value => patch('language', value)}
              options={[{ value: 'en', label: 'English' }, { value: 'nl', label: 'Nederlands' }]} />
            <SettingsPicker label={t('inline.home_icon')} value={draft.homeIcon || 'compass'} onChange={value => patch('homeIcon', value)}
              options={['compass', 'cookbook'].map((value, index) => ({
                value,
                label: [t('settings.homeIconCompass'), t('settings.homeIconCookbook')][index],
                icon: <HomeButtonIcon variant={value} size={19} />,
              }))} />
            <NotebookSettings scope={notebookScope} />
            <SettingsGroup title={t('fun.foundation.group')} open={searchMatch === 'fun.foundation.group'}>
              <FunSettings />
            </SettingsGroup>
          </div>
        )}

        {activeSection === 'recipes' && (
          <>
            <div className="settings-app-form settings-recipe-form">
              <SettingsPicker label={t('settings.searchBy')} value={draft.recipeSearchMode} onChange={value => patch('recipeSearchMode', value)}
                options={[
                  { value: 'title', label: t('settings.searchByName') },
                  { value: 'ingredient', label: t('settings.searchByIngredient') },
                ]} />
              <SettingsPicker label={t('settings.defaultUnits')} value={draft.unitSystem} onChange={value => patch('unitSystem', value)}
                options={[{ value: 'metric', label: 'g / ml' }, { value: 'us', label: 'cup / oz' }]} />
              <SettingsPicker label={t('settings.compactMode')} value={draft.compactMode ? 'on' : 'off'}
                onChange={value => patch('compactMode', value === 'on')}
                options={[{ value: 'off', label: t('inline.off') }, { value: 'on', label: t('inline.on') }]} />
            </div>
            <SettingsGroup title={t('settings.alwaysStocked')} open={searchMatch === 'settings.alwaysStocked'}>
              <AlwaysStockedEditor />
            </SettingsGroup>
          </>
        )}

        {activeSection === 'tags' && (
          <>
              <div style={{ marginBottom: 16 }}>
                <SegmentedControl
                value={tagsSubTab}
                onChange={setTagsSubTab}
                options={[
                  { value: 'recipe',     label: t('settings.recipeTags') },
                  { value: 'allergen',   label: t('settings.allergenTagsTab') },
                ]}
                />
              </div>
              {tagsSubTab === 'recipe' && (
                <TagsSection recipes={recipes} onRecipesChanged={onRecipesChanged} />
              )}
              {tagsSubTab === 'allergen' && (
                <IngredientAllergenSection />
              )}
          </>
        )}

        {activeSection === 'backup' && (
          <>
            <SettingsGroup title={t('fun.data.title')} open={!['settings.fullBackup', 'settings.printableCookbook', 'settings.importBackup', 'settings.storageLabel'].includes(searchMatch)}>
              <DataOverview recipes={recipes} scope={notebookScope} />
            </SettingsGroup>
            <SettingsGroup title={t('settings.keepCopyLabel')} open={['settings.fullBackup', 'settings.printableCookbook'].includes(searchMatch)}>
              <div className="settings-backup-card" style={cardStyle}>
                <div><RowLabel>{t('settings.fullBackup')}</RowLabel><div style={hintStyle}>{t(isOnDevice() ? 'settings.fullBackupDescDevice' : 'settings.fullBackupDesc')}</div></div>
                <button onClick={handleExportBackup} disabled={exporting} style={secondaryBtnStyle}>
                {exporting ? t('settings.exporting') : t('settings.downloadJson')}
                </button>
                {exportError && (
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--tomato-deep)', marginTop: 6 }}>
                  {exportError}
                </div>
                )}

                <div><RowLabel>{t('settings.printableCookbook')}</RowLabel><div style={hintStyle}>{t('settings.printableDesc')(recipes.length)}</div></div>
                <button onClick={handleExportPDF} style={secondaryBtnStyle}>{t('settings.exportPdf')}</button>
              </div>

            </SettingsGroup>
            <SettingsGroup title={t('settings.restoreLabel')} open={searchMatch === 'settings.importBackup'}>
              <TemplateImportCard existingRecipes={recipes} onImported={onRecipesChanged} />
              <ImportBackupCard
                existingRecipes={recipes}
                onImported={onRecipesChanged}
              />

            </SettingsGroup>
            <SettingsGroup title={t('settings.onThisDevice')} open={searchMatch === 'settings.storageLabel'}>
              <StorageCard />
            </SettingsGroup>
          </>
        )}
        {activeSection === 'general' && <SettingsCredits />}
        </div>
      </div>

      {showPdfFilter && (
        <PdfFilterSheet
          recipes={recipes}
          onConfirm={filtered => { setShowPdfFilter(false); exportCookbookPDF(filtered) }}
          onCancel={() => setShowPdfFilter(false)}
        />
      )}
    </div>
  )
}

// Five tabs and ~850 lines is the point where "which tab was that on again?"
// stops being a rare question.
function SettingsSearch({ sections, onJump }) {
  const { t } = useT()
  const [query, setQuery] = useState('')

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q.length < 2) return []
    return SEARCH_INDEX
      .map(entry => ({ ...entry, label: t(entry.key) }))
      .filter(entry =>
        String(entry.label).toLowerCase().includes(q) || entry.extra.includes(q)
      )
      .slice(0, 6)
  }, [query, t])

  const sectionLabel = (id) => sections.find(s => s.id === id)?.label || id

  return (
    <div className="settings-search">
      <input aria-label={t('settings.searchPlaceholder')}
        type="search"
        value={query}
        onChange={e => setQuery(e.target.value)}
        placeholder={t('settings.searchPlaceholder')}
        style={{
          width: '100%', padding: '8px 11px', borderRadius: 8,
          border: '1px solid var(--line)', background: 'var(--settings-field)',
          color: 'var(--charcoal)', fontFamily: 'var(--font-body)', fontSize: 13.5,
          boxSizing: 'border-box',
        }}
      />
      {results.length > 0 && (
        <div style={{
          position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 10, marginTop: 4,
          background: 'var(--card)', border: '1px solid var(--line-strong, var(--line))',
          borderRadius: 9, overflow: 'hidden', boxShadow: '0 8px 24px rgba(42,36,32,0.16)',
        }}>
          {results.map(result => (
            <button
              key={result.key}
              onClick={() => { onJump(result.section, result.key); setQuery('') }}
              style={{
                display: 'flex', width: '100%', alignItems: 'baseline', gap: 8,
                padding: '9px 12px', border: 'none', borderBottom: '1px solid var(--line)',
                background: 'none', cursor: 'pointer', textAlign: 'left',
              }}
            >
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, color: 'var(--charcoal)', flex: 1 }}>
                {result.label}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--charcoal-soft)' }}>
                {sectionLabel(result.section)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// "How much space is this taking" and "can I get it back", answerable without
// leaving the app.
function StorageCard() {
  const { t } = useT()
  const [usage, setUsage] = useState(() => readLocalStorageUsage())
  const [cachedCount, setCachedCount] = useState(() => readCachedRecipeCount())
  const [quota, setQuota] = useState(null)
  const [cleared, setCleared] = useState(null)
  const [confirmClear, setConfirmClear] = useState(false)

  useEffect(() => { readQuotaEstimate().then(setQuota) }, [])

  const refresh = () => {
    setUsage(readLocalStorageUsage())
    setCachedCount(readCachedRecipeCount())
    readQuotaEstimate().then(setQuota)
  }

  const handleClear = async () => {
    const removed = clearLocalCaches()
    await clearServiceWorkerCaches()
    refresh()
    setCleared(removed)
  }

  const quotaPct = quota?.quota ? Math.min(100, (quota.usage / quota.quota) * 100) : null

  return (
    <div style={cardStyle}>
      <RowLabel>{t('settings.storageLabel')}</RowLabel>
      <div style={hintStyle}>{t('settings.storageDesc')}</div>

      {quotaPct !== null && (
        <div style={{ margin: '4px 0 12px' }}>
          <div style={{ height: 7, borderRadius: 99, background: 'var(--parchment-dim)', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${Math.max(1, quotaPct)}%`, background: 'var(--sage)' }} />
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--charcoal-soft)', marginTop: 5 }}>
            {formatBytes(quota.usage)} {t('settings.storageOf')} {formatBytes(quota.quota)}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 12 }}>
        <StorageRow label={t('settings.storageRecipes')(cachedCount)} value={formatBytes(usage.recipeCache)} />
        <StorageRow label={t('settings.storageChecks')} value={formatBytes(usage.checkState)} />
        <StorageRow label={t('settings.storageSettings')} value={formatBytes(usage.flags)} />
      </div>

      <button onClick={() => setConfirmClear(true)} style={{ ...secondaryBtnStyle, width: '100%' }}>
        {t('settings.clearCache')}
      </button>
      {confirmClear && (
        <ConfirmDialog title={t('fun.data.cacheTitle')} body={t('fun.data.cacheBody')} confirmLabel={t('fun.data.cacheConfirm')} cancelLabel={t('fun.dialogs.cancel')}
          onConfirm={() => { setConfirmClear(false); handleClear() }} onCancel={() => setConfirmClear(false)} />
      )}
      <div style={{ ...hintStyle, marginTop: 6 }}>
        {cleared !== null ? t('settings.cacheCleared') : t('settings.clearCacheHint')}
      </div>
    </div>
  )
}

function StorageRow({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: 11.5 }}>
      <span style={{ color: 'var(--charcoal-soft)' }}>{label}</span>
      <span style={{ color: 'var(--charcoal)', fontWeight: 600 }}>{value}</span>
    </div>
  )
}

// Which build and which database — the two things you need before you can
// report a problem on a self-hosted copy.
function InstanceCard({ updateReady, onApplyUpdate, onCheckUpdate }) {
  const { t, lang } = useT()
  const [showNews, setShowNews] = useState(false)
  const info = useMemo(() => readInstanceInfo(), [])
  const [checking, setChecking] = useState(false)
  const [result, setResult] = useState(null)

  // The update banner has a dismiss button, and dismissing it used to be the
  // end of the road until the next reload — there was nowhere else to update
  // from, and no way to tell whether you were already current.
  const handleCheck = async () => {
    setChecking(true)
    setResult(null)
    const outcome = await onCheckUpdate?.()
    setChecking(false)
    if (!outcome?.supported) setResult('unsupported')
    else if (outcome.failed) setResult('failed')
    else setResult(outcome.found ? 'found' : 'current')
  }

  const RESULT_TEXT = {
    current: t('settings.updateCurrent'),
    found: t('settings.updateFound'),
    failed: t('settings.updateCheckFailed'),
    unsupported: t('settings.updateUnsupported'),
  }

  return <section className="settings-instance" aria-label={t('settings.instanceLabel')}>
    <div className="settings-instance__strip">
      <span><VersionTap>{t('inline.installed')} · v{__APP_VERSION__}</VersionTap></span>
      <button type="button" disabled={checking || (updateReady && !onApplyUpdate)} onClick={updateReady ? onApplyUpdate : handleCheck}>
        {updateReady ? t('settings.updateNow') : checking ? t('settings.updateChecking') : t('inline.check_updates')}
      </button>
      <button className="settings-instance__news" type="button" aria-expanded={showNews} onClick={() => setShowNews(open => !open)}>{t('inline.what_s_new')}</button>
    </div>
    <p className="settings-instance__status" role="status">{updateReady ? t('settings.updateWaiting') : checking ? t('settings.updateChecking') : RESULT_TEXT[result]}</p>
    {showNews && <div className="settings-news" id="settings-news">
      <h2 id="settings-news-title">{t('inline.what_s_new')}</h2>
      <p>{t('inline.settings_has_compact_binder_tabs')}</p>
      <dl>
        <div><dt>{t('settings.instanceVersion')}</dt><dd>v{__APP_VERSION__}</dd></div>
        <div><dt>{t('settings.instanceBuild')}</dt><dd>{info.buildDate ? info.buildDate.replace('T', ' ').slice(0, 19) + ' UTC' : t('settings.instanceUnknown')}</dd></div>
        <div><dt>{t('settings.instanceProject')}</dt><dd>{info.projectRef || t('settings.instanceUnknown')}</dd></div>
        {__BUILD_COMMIT__ && <div><dt>Git commit</dt><dd><a href={REPOSITORY_URL + '/commit/' + __BUILD_COMMIT__}>{__BUILD_COMMIT__.slice(0, 7)}</a></dd></div>}
      </dl>
      <ReleaseNotesList lang={lang} />
      <a href={REPOSITORY_URL + '/blob/main/changelog.md'}>{t('settings.instanceChangelog')}</a>
      <button type="button" onClick={() => setShowNews(false)}>{t('inline.close')}</button>
    </div>}
  </section>
}

function ImportBackupCard({ existingRecipes, onImported }) {
  const { t } = useT()
  const fileRef = useRef(null)
  const [parsed, setParsed] = useState(null)
  const [summary, setSummary] = useState(null)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(null)
  const [error, setError] = useState(null)
  const [done, setDone] = useState(null)

  const reset = () => {
    setParsed(null); setSummary(null)
    setError(null); setProgress(null); setDone(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  const handleFile = async (file) => {
    if (!file) return
    setError(null); setDone(null)
    try {
      const text = await file.text()
      const result = parseBackup(text)
      setParsed(result)
      setSummary(summariseAgainst(result, existingRecipes))
    } catch (err) {
      reset()
      setError(err instanceof ImportError ? err.message : t('settings.importGenericError'))
    }
  }

  const handleImport = async () => {
    setBusy(true); setError(null); setProgress(null)
    try {
      const { data: userData } = await supabase.auth.getUser()
      const userId = userData?.user?.id
      const report = await importBackup(supabase, userId, parsed, {
        onProgress: (step, i, total) => setProgress({ step, i, total }),
      })
      const restored = Object.values(report.inserted).reduce((a, b) => a + b, 0)
      setDone({ restored })
      setParsed(null); setSummary(null)
      if (fileRef.current) fileRef.current.value = ''
      await onImported?.()
    } catch (err) {
      setError(t('settings.importInterrupted')(err instanceof ImportError ? err.message : t('settings.importGenericError')))
      await onImported?.()
    } finally {
      setBusy(false); setProgress(null)
    }
  }

  return (
    <div style={cardStyle}>
      <RowLabel>{t('settings.importBackup')}</RowLabel>
      <div style={hintStyle}>{t('settings.importDesc')}</div>

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        onChange={e => handleFile(e.target.files?.[0])}
        style={{ display: 'none' }}
      />
      <button
        onClick={() => fileRef.current?.click()}
        disabled={busy}
        style={{ ...secondaryBtnStyle, width: '100%' }}
      >{t('settings.chooseBackupFile')}</button>

      {error && (
        <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--tomato-deep)', marginTop: 8 }}>
          {error}
        </div>
      )}

      {done && (
        <div style={{
          marginTop: 10, padding: '10px 12px', borderRadius: 8,
          background: 'var(--sage-light)', fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--charcoal)',
        }}>{t('settings.importDone')(done.restored)}</div>
      )}

      {parsed && summary && (
        <div style={{ marginTop: 12, border: '1px solid var(--line)', borderRadius: 10, padding: 12 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--charcoal-soft)', marginBottom: 8 }}>
            {t('settings.importFound')}
            {parsed.exportedAt && ` · ${parsed.exportedAt.slice(0, 10)}`}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 12 }}>
            {IMPORT_TABLES.filter(table => parsed.counts[table] > 0).map(table => (
              <div key={table} style={{
                display: 'flex', justifyContent: 'space-between',
                fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--charcoal)',
              }}>
                <span>{t(`settings.importTable.${table}`, table)}</span>
                <span style={{ fontWeight: 700 }}>
                  {parsed.counts[table]}
                  {table === 'recipes' && summary.newCount > 0 && (
                    <span style={{ color: 'var(--sage)', fontWeight: 600 }}> · {t('settings.importNew')(summary.newCount)}</span>
                  )}
                </span>
              </div>
            ))}
          </div>

          <div style={hintStyle}>{t('settings.importMergeHint')}</div>

          {progress && (
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--charcoal-soft)', marginTop: 10 }}>
              {progress.step} {progress.total ? `${progress.i}/${progress.total}` : ''}
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button onClick={reset} disabled={busy} style={{ ...secondaryBtnStyle, flex: 1 }}>
              {t('settings.importCancel')}
            </button>
            <button
              onClick={handleImport}
              disabled={busy}
              style={{
                flex: 2, padding: '11px 0', borderRadius: 9, border: 'none',
                background: 'var(--tomato)',
                color: '#fffdf9', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 14,
                cursor: busy ? 'default' : 'pointer',
                opacity: busy ? 0.5 : 1,
              }}
            >{busy ? t('settings.importing') : t('settings.importStart')}</button>
          </div>
        </div>
      )}
    </div>
  )
}

// One ingredient at a time, with a Confirm. 351 rows in a scrolling list reads
// as endless; a single card with a count left reads as finite.
//
// Mounted with key={row.key} so each ingredient gets a fresh component and the
// draft resets by itself, rather than syncing state in an effect.
function ReviewCard({ row, allergenKeys, busy, remaining, onConfirm, onSkip, onClose }) {
  const { t } = useT()
  const [tags, setTags] = useState(() => row.tags || [])

  const toggle = (key) => setTags(prev => (
    prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
  ))

  return (
    <div style={{
      marginTop: 10, border: '1px solid var(--tomato)', borderRadius: 10,
      padding: '12px 13px', background: 'var(--card)',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
        <span style={{ fontFamily: 'var(--font-body)', fontSize: 15, fontWeight: 700, color: 'var(--charcoal)' }}>
          {row.canonical_name}
        </span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--charcoal-soft)', flexShrink: 0 }}>
          {t('settings.reviewRemaining')(remaining)}
        </span>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, margin: '10px 0' }}>
        {allergenKeys.map(key => {
          const on = tags.includes(key)
          return (
            <button
              key={key}
              onClick={() => toggle(key)}
              style={{
                padding: '4px 11px', borderRadius: 99, cursor: 'pointer',
                border: `1px solid ${on ? 'var(--tomato)' : 'var(--line)'}`,
                background: on ? 'var(--tomato)' : 'var(--card)',
                color: on ? '#fffdf9' : 'var(--charcoal-soft)',
                fontFamily: 'var(--font-mono)', fontSize: 11.5, fontWeight: 600,
              }}
            >{t(`allergens.${key}`, ALLERGEN_LABELS[key])}</button>
          )
        })}
      </div>

      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--charcoal-soft)', marginBottom: 9 }}>
        {tags.length === 0 ? t('settings.reviewNoneHint') : t('settings.reviewSomeHint')}
      </div>

      <div style={{ display: 'flex', gap: 7 }}>
        <button onClick={onSkip} disabled={busy} style={{ ...secondaryBtnStyle, flex: 1 }}>
          {t('settings.reviewSkip')}
        </button>
        <button
          onClick={() => onConfirm(tags)}
          disabled={busy}
          style={{
            flex: 2, padding: '10px 0', borderRadius: 9, border: 'none',
            background: 'var(--sage)', color: '#fffdf9',
            fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 13.5,
            cursor: busy ? 'default' : 'pointer', opacity: busy ? 0.6 : 1,
          }}
        >{busy ? t('settings.reviewSaving') : t('settings.reviewConfirm')}</button>
      </div>

      <button
        onClick={onClose}
        style={{
          background: 'none', border: 'none', cursor: 'pointer', marginTop: 7,
          color: 'var(--charcoal-soft)', fontFamily: 'var(--font-mono)', fontSize: 11, width: '100%',
        }}
      >{t('settings.reviewStop')}</button>
    </div>
  )
}

function PdfFilterSheet({ recipes, onConfirm, onCancel }) {
  const { t } = useT()
  // Recipes with no category used to be silently unselectable — dropped by
  // filter(Boolean) here and by `selected.has(r.category)` below — so "Select
  // all" never actually meant all. UNCATEGORIZED stands in for null so they can
  // be included, matching the "Uncategorized" bucket generateCookbookHtml
  // already renders.
  const hasUncategorized = useMemo(() => recipes.some(r => !r.category), [recipes])
  const allCategories = useMemo(() => {
    const named = [...new Set(recipes.map(r => r.category).filter(Boolean))].sort()
    return hasUncategorized ? [...named, UNCATEGORIZED] : named
  }, [recipes, hasUncategorized])
  const [selected, setSelected] = useState(new Set(allCategories))

  const toggle = (cat) => setSelected(prev => {
    const next = new Set(prev)
    if (next.has(cat)) next.delete(cat)
    else next.add(cat)
    return next
  })

  const filtered = recipes.filter(r => selected.has(r.category || UNCATEGORIZED))

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(42,36,32,0.6)', display: 'flex', alignItems: 'flex-end' }}>
      <div style={{ background: 'var(--card)', width: '100%', borderRadius: '16px 16px 0 0', padding: '20px 20px 40px', maxHeight: '80dvh', overflowY: 'auto' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, color: 'var(--charcoal)', marginBottom: 6 }}>
          {t('settings.pdfFilter.title')}
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--charcoal-soft)', marginBottom: 16 }}>
          {t('settings.pdfFilter.hint')(filtered.length)}
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <button onClick={() => setSelected(new Set(allCategories))} style={smallToggleBtnStyle}>{t('settings.pdfFilter.all')}</button>
          <button onClick={() => setSelected(new Set())} style={smallToggleBtnStyle}>{t('settings.pdfFilter.none')}</button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {allCategories.map(cat => (
            <label key={cat} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 0', cursor: 'pointer', borderBottom: '1px solid var(--line)' }}>
              <input type="checkbox" checked={selected.has(cat)} onChange={() => toggle(cat)} style={{ width: 18, height: 18, accentColor: 'var(--tomato)', flexShrink: 0 }} />
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--charcoal)', flex: 1 }}>
                {cat === UNCATEGORIZED ? t('settings.pdfFilter.uncategorized') : cat}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--charcoal-soft)' }}>
                {recipes.filter(r => r.category === cat).length}
              </span>
            </label>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
          <button onClick={onCancel} style={{ ...secondaryBtnStyle, flex: 1 }}>{t('settings.cancel')}</button>
          <button
            onClick={() => onConfirm(filtered)}
            disabled={filtered.length === 0}
            style={{
              flex: 2, padding: '12px 0', borderRadius: 9, border: 'none',
              background: filtered.length === 0 ? 'var(--line)' : 'var(--tomato)',
              color: filtered.length === 0 ? 'var(--charcoal-soft)' : '#fffdf9',
              fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 14,
              cursor: filtered.length === 0 ? 'default' : 'pointer',
            }}
          >{t('settings.pdfFilter.export')(filtered.length)}</button>
        </div>
      </div>
    </div>
  )
}

function PasswordForm({ userEmail }) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    setMessage('')
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) return setMessage(`${t('settings.passwordFailed')} ${error.message}`)
    setPassword('')
    setOpen(false)
    setMessage(t('settings.passwordSaved'))
  }
  return <>
    <button className="settings-sign-out" type="button" aria-expanded={open} onClick={() => { setOpen(!open); setMessage('') }}>{t('settings.choosePassword')}</button>
    {open && <form className="settings-password" onSubmit={save}>
      <input type="email" value={userEmail || ''} readOnly hidden autoComplete="username" />
      <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} placeholder={t('settings.newPassword')} aria-label={t('settings.newPassword')} />
      <button type="submit" disabled={busy} style={secondaryBtnStyle}>{t('settings.savePassword')}</button>
    </form>}
    {message && <p className="settings-password__message" role="status">{message}</p>}
  </>
}

function GeneralSection({ userEmail }) {
  const { t } = useT()
  const online = useOnline()
  return <details className="settings-profile">
    <summary className="settings-account-card">
      <span className="settings-account-card__avatar" aria-hidden="true">{userEmail?.slice(0, 1).toUpperCase() || 'A'}</span>
      <span><b>{t('settings.cookbookAccount')}</b><small>{isOnDevice() ? t('settings.onDevice') : userEmail || t('settings.signedIn')}</small></span>
      <span className="settings-profile__status">{!isOnDevice() && (online ? t('settings.statusOnline') : t('settings.statusOffline'))} <span aria-hidden="true">›</span></span>
    </summary>
    <div style={{ padding: '0 12px 12px' }}><BirthdayField /></div>
    {isOnDevice() ? <p className="settings-password__message">{t('settings.onDeviceTip')}</p> : <PasswordForm userEmail={userEmail} />}
    <button className="settings-sign-out" type="button" onClick={() => supabase.auth.signOut({ scope: 'local' })}>{isOnDevice() ? t('settings.leaveDevice') : t('settings.signOut')}</button>
  </details>
}

const REPOSITORY_URL = 'https://github.com/HoltropAF/myrecipes'
const CREATOR_LINKS = [
  ['GitHub', REPOSITORY_URL], ['Instagram', 'https://instagram.com/AnnuhFloor'],
  ['Threads', 'https://www.threads.com/@annuhfloor'], ['TikTok', 'https://www.tiktok.com/@annuhfloor98'],
  ['Vinted', 'https://www.vinted.nl/member/50873825'], ['Spotify', 'https://open.spotify.com/user/lxvqdy1rt317aiskee5fh6bpm'],
]

function SettingsQuickLinks() {
  const { t } = useT()
  return <section className="settings-quick-links">
    <h2>{t('inline.quick_links')}</h2>
    <a href={REPOSITORY_URL + '/issues/new'}>{t('inline.report_a_bug_or_suggest')} <span aria-hidden="true">↗</span></a>
    <a href={REPOSITORY_URL}>{t('inline.view_the_repository')} <span aria-hidden="true">↗</span></a>
    <a href={REPOSITORY_URL + '/wiki'}>{t('inline.documentation_help')} <span aria-hidden="true">↗</span></a>
  </section>
}

function SettingsCredits() {
  const { t } = useT()
  return <footer className="settings-footer-links">
    <LogoButton />
    <div>Built by</div>
    <div className="settings-footer-signature">AnnuhFloor</div>
    <div className="settings-credit-social">{CREATOR_LINKS.map(([label, url], index) => <span key={label}>
      {index > 0 && <span aria-hidden="true"> · </span>}<a href={url}>{label}</a>
    </span>)}</div>
    <p className="settings-footer-afterword">{t('settings.creatorThanks')}<br />
      <a href="https://buymeacoffee.com/annuhfloor" target="_blank" rel="noopener noreferrer">Buy me a coffee</a>
    </p>
  </footer>
}

function AlwaysStockedEditor() {
  const { t, lang } = useT()
  const addLabel = lang === 'nl' ? 'Ingrediënt toevoegen' : 'Add an ingredient'
  const [items, setItems] = useState(() => [...getAlwaysStocked()])
  const [input, setInput] = useState('')
  const update = next => { setItems(next); saveAlwaysStocked(next) }
  const add = () => {
    const value = input.trim().toLowerCase()
    if (!value || items.includes(value)) return
    update([...items, value]); setInput('')
  }
  const reset = () => update([...ALWAYS_STOCKED])

  return <div style={cardStyle}>
    <div style={hintStyle}>{t('settings.alwaysStockedHint')}</div>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '12px 0' }}>
      {items.map(item => <button key={item} onClick={() => update(items.filter(value => value !== item))} title={t('settings.removeItem')(item)} aria-label={t('settings.removeItem')(item)} style={stockedChipStyle}>{item} ×</button>)}
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 7 }}>
      <input aria-label={addLabel} value={input} onChange={event => setInput(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') add() }} placeholder={addLabel} style={selectStyle} />
      <button onClick={add} disabled={!input.trim()} style={secondaryBtnStyle}>{t('settings.addBtn')}</button>
    </div>
    <button onClick={reset} style={{ ...secondaryBtnStyle, marginTop: 9 }}>{t('settings.restoreDefaults')}</button>
  </div>
}

const stockedChipStyle = { minHeight: 29, padding: '4px 9px', border: '1px solid var(--line)', borderRadius: 99, background: 'var(--parchment-dim)', color: 'var(--tomato-deep)', fontFamily: 'var(--font-mono)', fontSize: 10, cursor: 'pointer' }

function TagsSection({ recipes, onRecipesChanged }) {
  const { t } = useT()
  const [renaming, setRenaming] = useState(null)
  const [renameValue, setRenameValue] = useState('')
  const [busy, setBusy] = useState(false)

  const tagCounts = useMemo(() => {
    const counts = {}
    for (const r of recipes) {
      for (const tag of (r.tags || [])) counts[tag] = (counts[tag] || 0) + 1
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1])
  }, [recipes])

  const startRename = (tag) => { setRenaming(tag); setRenameValue(tag) }

  const applyToRecipes = async (mapFn) => {
    setBusy(true)
    const affected = recipes.filter(r => (r.tags || []).length > 0)
    for (const r of affected) {
      const nextTags = mapFn(r.tags || [])
      if (JSON.stringify(nextTags) === JSON.stringify(r.tags || [])) continue
      await supabase.from('recipes').update({ tags: nextTags }).eq('id', r.id)
    }
    setBusy(false)
    onRecipesChanged?.()
  }

  const commitRename = async () => {
    const clean = renameValue.trim()
    const oldTag = renaming
    setRenaming(null)
    if (!clean || clean === oldTag) return
    await applyToRecipes(tags => {
      if (!tags.includes(oldTag)) return tags
      const next = tags.filter(tag => tag !== oldTag)
      if (!next.includes(clean)) next.push(clean)
      return next
    })
  }

  const deleteTag = async (tag) => {
    await applyToRecipes(tags => tags.filter(t => t !== tag))
  }

  return (
    <>
      <SectionLabel>{t('settings.manageTags')}</SectionLabel>
      <div style={cardStyle}>
        {tagCounts.length === 0 && (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--charcoal-soft)' }}>
            {t('settings.noTagsYet')}
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {tagCounts.map(([tag, count]) => (
            <div key={tag} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {renaming === tag ? (
                <>
                  <input
                    autoFocus value={renameValue} onChange={e => setRenameValue(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') setRenaming(null) }}
                    style={{ flex: 1, padding: '7px 10px', borderRadius: 8, border: '1px solid var(--tomato)', fontFamily: 'var(--font-body)', fontSize: 13 }}
                  />
                  <button onClick={commitRename} disabled={busy} style={linkBtnStyle}>{t('settings.save')}</button>
                  <button onClick={() => setRenaming(null)} style={linkBtnStyle}>{t('settings.cancel')}</button>
                </>
              ) : (
                <>
                  <span style={{
                    fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--sage)',
                    background: 'var(--sage-light)', borderRadius: 99, padding: '4px 10px',
                  }}>{tag}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--charcoal-soft)' }}>×{count}</span>
                  <div style={{ marginLeft: 'auto', display: 'flex', gap: 12 }}>
                    <button onClick={() => startRename(tag)} disabled={busy} style={linkBtnStyle}>{t('settings.rename')}</button>
                    <button onClick={() => deleteTag(tag)} disabled={busy} style={{ ...linkBtnStyle, color: 'var(--tomato)' }}>{t('settings.delete')}</button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--charcoal-soft)', padding: '0 4px' }}>
        {t('settings.tagsHint')}
      </div>
    </>
  )
}

function IngredientAllergenSection() {
  const { t } = useT()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [newName, setNewName] = useState('')
  const [adding, setAdding] = useState(false)
  const [onlyUnreviewed, setOnlyUnreviewed] = useState(false)
  const [tagError, setTagError] = useState(null)
  const [reviewing, setReviewing] = useState(false)
  useBackLayer(reviewing, () => setReviewing(false), 'allergen-review')
  // Skipping is per-session and deliberately not persisted: "not now" should
  // not become "never ask again".
  const [skipped, setSkipped] = useState(() => new Set())

  const allergenKeys = Object.keys(ALLERGEN_LABELS)

  const [isEditor, setIsEditor] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const [{ rows: loaded }, editor] = await Promise.all([loadDictionary(), canEditDictionary()])
      if (!cancelled) {
        setRows(loaded)
        setIsEditor(editor)
        setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [])

  const unreviewedCount = useMemo(() => rows.filter(r => !r.reviewed).length, [rows])

  const filtered = useMemo(() => {
    let list = rows
    if (onlyUnreviewed) list = list.filter(r => !r.reviewed)
    const q = search.trim().toLowerCase()
    if (q) list = list.filter(r => r.canonical_name.toLowerCase().includes(q))
    return list
  }, [rows, search, onlyUnreviewed])

  // Editors change the shared list; everyone else saves their own tags, which
  // only affect their own recipes (see src/lib/dictionary.js).
  const saveTags = async (row, tags) => {
    setBusyId(row.key)
    const { row: saved, error } = await saveWordTags(row, tags, isEditor)
    if (error) setTagError(tagErrorMessage(error, t))
    else {
      setTagError(null)
      setRows(prev => prev.map(r => r.key === row.key ? saved : r))
    }
    setBusyId(null)
  }

  const toggleTag = (row, key) => {
    const has = (row.tags || []).includes(key)
    return saveTags(row, has ? row.tags.filter(x => x !== key) : [...(row.tags || []), key])
  }

  const markNone = (row) => saveTags(row, [])

  const queue = useMemo(
    () => rows.filter(r => !r.reviewed && !skipped.has(r.key)),
    [rows, skipped]
  )
  const currentReview = queue[0] || null
  const reviewedCount = rows.length - unreviewedCount
  const progressPct = rows.length > 0 ? (reviewedCount / rows.length) * 100 : 0

  // One write per decision, unlike the inline list where every tag tap is its
  // own round trip — in the queue you set the whole answer, then confirm it.
  const saveReview = (row, tags) => saveTags(row, tags)

  const deleteRow = async (row) => {
    setBusyId(row.key)
    const { row: after, error } = await removeWord(row, isEditor)
    if (error) setTagError(tagErrorMessage(error, t))
    else {
      setTagError(null)
      setRows(prev => after ? prev.map(r => r.key === row.key ? after : r) : prev.filter(r => r.key !== row.key))
    }
    setBusyId(null)
  }

  const addIngredient = async () => {
    const clean = newName.trim().toLowerCase()
    if (!clean || adding) return
    if (rows.some(r => r.key === clean)) {
      setNewName('')
      return
    }
    setAdding(true)
    const { row, error } = await addWord(clean, isEditor)
    if (error) setTagError(tagErrorMessage(error, t))
    else if (row) {
      setTagError(null)
      setRows(prev => [...prev, row].sort((a, b) => a.canonical_name.localeCompare(b.canonical_name)))
      setNewName('')
    }
    setAdding(false)
  }

  return (
    <>
      <SectionLabel>{t('settings.manageAllergenTags')}</SectionLabel>
      <div style={cardStyle}>
        {!loading && (
          <div style={{
            fontFamily: 'var(--font-body)', fontSize: 12.5, lineHeight: 1.45, color: 'var(--charcoal)',
            background: isEditor ? 'var(--sage-light)' : 'var(--parchment-dim)', borderRadius: 9,
            padding: '9px 11px', marginBottom: 10,
          }}>
            {isEditor ? t('settings.dictEditorNote') : t('settings.dictPersonalNote')}
          </div>
        )}
        <input
          type="text" value={search} onChange={e => setSearch(e.target.value)}
          placeholder={t('settings.searchIngredients')}
          style={{ ...inputLikeStyle, width: '100%', marginBottom: 10, boxSizing: 'border-box' }}
        />

        <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
          <input
            type="text" value={newName} onChange={e => setNewName(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') addIngredient() }}
            placeholder={t('settings.addIngredientPlaceholder')}
            style={{ ...inputLikeStyle, flex: 1, boxSizing: 'border-box' }}
          />
          <button onClick={addIngredient} disabled={!newName.trim() || adding} style={{ ...secondaryBtnStyle, flexShrink: 0 }}>
            {t('settings.add')}
          </button>
        </div>

        {rows.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--charcoal-soft)' }}>
                {t('settings.reviewProgress')}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--charcoal)', fontWeight: 700 }}>
                {reviewedCount} / {rows.length}
              </span>
            </div>
            <div style={{ height: 7, borderRadius: 99, background: 'var(--parchment-dim)', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${Math.max(progressPct, 1)}%`, background: 'var(--sage)' }} />
            </div>

            {unreviewedCount > 0 && !reviewing && (
              <button
                onClick={() => { setReviewing(true); setSkipped(new Set()) }}
                style={{ ...secondaryBtnStyle, width: '100%', marginTop: 10 }}
              >{t('settings.startReview')(unreviewedCount)}</button>
            )}

            {reviewing && currentReview && (
              <ReviewCard
                key={currentReview.key}
                row={currentReview}
                allergenKeys={allergenKeys}
                busy={busyId === currentReview.key}
                remaining={queue.length}
                onConfirm={(tags) => saveReview(currentReview, tags)}
                onSkip={() => setSkipped(prev => new Set(prev).add(currentReview.key))}
                onClose={() => setReviewing(false)}
              />
            )}

            {reviewing && !currentReview && (
              <div style={{
                marginTop: 10, padding: '12px 14px', borderRadius: 9, background: 'var(--sage-light)',
                fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--charcoal)',
              }}>
                {t('settings.reviewCleared')}
                <button
                  onClick={() => setReviewing(false)}
                  style={{ ...secondaryBtnStyle, width: '100%', marginTop: 8 }}
                >{t('settings.reviewDone')}</button>
              </div>
            )}
          </div>
        )}

        {tagError && (
          <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--tomato-deep)', marginBottom: 10 }}>
            {tagError}
          </div>
        )}

        <button
          onClick={() => setOnlyUnreviewed(v => !v)}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 14,
            padding: '6px 12px', borderRadius: 99, cursor: 'pointer',
            border: `1px solid ${onlyUnreviewed ? 'var(--tomato)' : 'var(--line)'}`,
            background: onlyUnreviewed ? 'var(--tomato)' : 'var(--card)',
            color: onlyUnreviewed ? '#fffdf9' : 'var(--charcoal-soft)',
            fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600,
          }}
        >
          {t('settings.onlyUnreviewed')} {unreviewedCount > 0 && `(${unreviewedCount})`}
        </button>

        {loading && (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--charcoal-soft)' }}>
            {t('settings.loading')}
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--charcoal-soft)' }}>
            {onlyUnreviewed ? t('settings.allReviewed') : t('settings.noIngredientsFound')}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 420, overflowY: 'auto' }}>
          {filtered.map(row => {
            const hasNoTags = (row.tags || []).length === 0
            return (
              <div key={row.key} style={{ borderBottom: '1px solid var(--line)', paddingBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span style={{ fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 14, color: 'var(--charcoal)' }}>
                    {row.canonical_name}
                  </span>
                  {!row.reviewed && (
                    <span style={{
                      fontFamily: 'var(--font-mono)', fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.04em',
                      color: 'var(--tomato-deep)', background: 'var(--tomato-light, rgba(196,90,60,0.12))',
                      borderRadius: 99, padding: '2px 7px',
                    }}>{t('settings.unreviewed')}</span>
                  )}
                  {row.mine && (
                    <span style={{
                      fontFamily: 'var(--font-mono)', fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.04em',
                      color: 'var(--sage)', background: 'var(--sage-light)', borderRadius: 99, padding: '2px 7px',
                    }}>{row.inShared ? t('settings.dictYourVersion') : t('settings.dictYourWord')}</span>
                  )}
                  {(row.mine || isEditor) && (
                    <button
                      onClick={() => deleteRow(row)} disabled={busyId === row.key}
                      style={{ ...linkBtnStyle, marginLeft: 'auto', color: 'var(--tomato)' }}
                    >{row.mine && row.inShared ? t('settings.dictReset') : t('settings.delete')}</button>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    onClick={() => markNone(row)}
                    disabled={busyId === row.key}
                    style={{
                      fontFamily: 'var(--font-mono)', fontSize: 11, padding: '4px 10px', borderRadius: 99,
                      border: `1px solid ${row.reviewed && hasNoTags ? 'var(--charcoal)' : 'var(--line)'}`,
                      background: row.reviewed && hasNoTags ? 'var(--charcoal)' : 'var(--card)',
                      color: row.reviewed && hasNoTags ? '#fffdf9' : 'var(--charcoal-soft)',
                      cursor: 'pointer', fontWeight: 600,
                    }}
                  >{t('settings.none')}</button>
                  {allergenKeys.map(key => {
                    const active = (row.tags || []).includes(key)
                    return (
                      <button
                        key={key}
                        onClick={() => toggleTag(row, key)}
                        disabled={busyId === row.key}
                        style={{
                          fontFamily: 'var(--font-mono)', fontSize: 11, padding: '4px 10px', borderRadius: 99,
                          border: `1px solid ${active ? 'var(--tomato)' : 'var(--line)'}`,
                          background: active ? 'var(--tomato)' : 'var(--card)',
                          color: active ? '#fffdf9' : 'var(--charcoal-soft)',
                          cursor: 'pointer',
                        }}
                      >{t(`allergens.${key}`, ALLERGEN_LABELS[key])}</button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--charcoal-soft)', padding: '0 4px' }}>
        {t('settings.allergenTagsHint')}
      </div>
      <div style={{
        fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--tomato-deep)', padding: '8px 4px 0',
        lineHeight: 1.5,
      }}>
        ⚠️ {t('settings.allergenDisclaimer')}
      </div>
    </>
  )
}

function SettingsGroup({ title, open, children }) {
  return <details className="settings-group" name="settings-section" open={open}>
    <summary className="cookbook-disclosure"><span aria-hidden="true" className="settings-group__arrow">›</span>{title}</summary>
    <div className="settings-group__content">{children}</div>
  </details>
}

function SectionLabel({ children }) {
  return <h3 className="settings-group__label">{children}</h3>
}

function RowLabel({ children }) {
  return (
    <div style={{ fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 14, color: 'var(--charcoal)', marginBottom: 8 }}>
      {children}
    </div>
  )
}

function SegmentedControl({ label, value, onChange, options, variant }) {
  return <div className={variant === "theme" ? "settings-theme-buttons" : "settings-segments"} role="group" aria-label={label}>
    {options.map(option => <button key={option.value} type="button" aria-pressed={value === option.value}
      onClick={() => onChange(option.value)}>{option.icon}{option.label}</button>)}
  </div>
}

// What's new, newest first: the lines each release adds (see lib/releaseNotes.js).
function ReleaseNotesList({ lang }) {
  const notes = releaseNotesFor(lang)
  if (!notes.length) return null
  return <div className="settings-release__notes">
    {notes.map(release => <section key={release.version}>
      <h3>v{release.version} <small>{release.date}</small></h3>
      <ul>{release.lines.map(line => <li key={line}>{line}</li>)}</ul>
    </section>)}
  </div>
}

const truffleOption = label => ({
  value: 'truffle',
  label,
  icon: <span className="settings-picker__swatch" aria-hidden="true"
    style={{ backgroundImage: 'linear-gradient(135deg, #9a6b2f 50%, #6f4a1c 50%)' }} />,
})

const PALETTE_OPTIONS = [
  ['blush', 'Blush', '#b96f72', '#803c44'],
  ['forest', 'Forest', '#477a5e', '#315c47'],
  ['sunset', 'Sunset', '#dc704c', '#b95034'],
  ['ocean', 'Ocean', '#4f8995', '#356b78'],
  ['midnight', 'Midnight', '#8876b7', '#6654a0'],
].map(([value, label, accent, deep]) => ({
  value,
  label,
  icon: <span className="settings-picker__swatch" aria-hidden="true"
    style={{ backgroundImage: 'linear-gradient(135deg, ' + accent + ' 50%, ' + deep + ' 50%)' }} />,
}))

function ThemeIcon({ value }) {
  const paths = {
    light: 'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
    dark: 'M21 13a9 9 0 1 1-10-10 7 7 0 0 0 10 10Z',
    auto: 'M4 5h16v11H4zM8 20h8m-4-4v4',
  }
  return <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[value]} /></svg>
}

function SettingsPicker({ label, value, onChange, options }) {
  const id = useId()
  const menuRef = useRef(null)
  const triggerRef = useRef(null)
  const current = options.find(option => option.value === value) || options[0]

  function positionMenu(event) {
    const menu = menuRef.current
    if (menu.matches(':popover-open')) return
    const rect = event.currentTarget.getBoundingClientRect()
    const width = Math.max(rect.width, 138)
    const below = window.innerHeight - rect.bottom - 8
    const above = rect.top - 8
    const openUp = below < options.length * 38 && above > below
    menu.style.left = Math.max(8, rect.right - width) + 'px'
    menu.style.width = width + 'px'
    menu.style.maxHeight = Math.min(200, openUp ? above : below) + 'px'
    menu.style.top = openUp ? 'auto' : rect.bottom + 2 + 'px'
    menu.style.bottom = openUp ? window.innerHeight - rect.top + 2 + 'px' : 'auto'
  }

  return <div className="settings-app-row">
    <span className="settings-app-label">{label}</span>
    <button className="settings-picker" type="button" ref={triggerRef} popoverTarget={id}
      aria-label={label + ': ' + current.label} onClick={positionMenu}>
      {current.label}<span aria-hidden="true">›</span>
    </button>
    <div id={id} ref={menuRef} popover="auto" className="settings-picker__overlay" role="group" aria-label={label}>
      {options.map(option => <button key={option.value} type="button" aria-pressed={current.value === option.value}
        onClick={() => { menuRef.current.hidePopover(); onChange(option.value); triggerRef.current.focus() }}>
        {option.icon}<span>{option.label}</span>{current.value === option.value && <span className="settings-picker__check" aria-hidden="true">✓</span>}
      </button>)}
    </div>
  </div>
}

const cardStyle = {
  background: 'var(--settings-card, var(--card))', border: '1px solid var(--line)', borderRadius: 11, padding: '10px 14px', marginBottom: 12,
}
const hintStyle = {
  fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--charcoal-soft)', marginTop: 8,
}
const selectStyle = {
  width: '100%', padding: '10px 12px', borderRadius: 9, border: '1px solid var(--line)',
  background: 'var(--settings-field)', color: 'var(--charcoal)', fontFamily: 'var(--font-body)', fontSize: 14,
}
const inputLikeStyle = {
  padding: '9px 12px', borderRadius: 9, border: '1px solid var(--line)',
  background: 'var(--settings-field)', color: 'var(--charcoal)', fontFamily: 'var(--font-body)', fontSize: 14,
}
const secondaryBtnStyle = {
  minHeight: 29, padding: '5px 12px', borderRadius: 7, border: '1px solid var(--tomato)',
  background: 'none', color: 'var(--tomato-deep)', fontFamily: 'var(--font-body)',
  fontWeight: 700, fontSize: 14, cursor: 'pointer', textAlign: 'center',
}
const linkBtnStyle = {
  background: 'none', border: 'none', cursor: 'pointer', color: 'var(--tomato-deep)',
  fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, padding: 0,
}
const smallToggleBtnStyle = {
  padding: '6px 12px', borderRadius: 99, border: '1px solid var(--line)',
  background: 'var(--parchment-dim)', color: 'var(--charcoal)', fontFamily: 'var(--font-body)',
  fontSize: 12, fontWeight: 600, cursor: 'pointer',
}

// The database refuses edits to existing dictionary words from anyone who is not
// a dictionary editor (error code 42501, see supabase-schema.sql). Say so,
// instead of the generic "check your connection".
function tagErrorMessage(error, t) {
  return error?.code === '42501' ? t('settings.tagEditorOnly') : t('settings.tagSaveError')
}
