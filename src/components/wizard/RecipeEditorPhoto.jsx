import { useRef, useState } from 'react'

const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value))

export default function RecipeEditorPhoto({ title, src, nl, onFile, onUrl, onCrop }) {
  const dialog = useRef(null)
  const frame = useRef(null)
  const drag = useRef(null)
  const [file, setFile] = useState(null)
  const [url, setUrl] = useState('')
  const [crop, setCrop] = useState({ zoom: 1, x: 0, y: 0 })

  function move(next) {
    const limit = (next.zoom - 1) / 2
    const position = { zoom: next.zoom, x: clamp(next.x, limit), y: clamp(next.y, limit) }
    setCrop(position)
    onCrop(position.zoom > 1 ? position : null)
  }

  return <div className="recipe-editor__photo">
    <div className="recipe-editor__photo-frame" ref={frame}>
      {src ? <img src={src} alt={nl ? 'Receptfoto' : 'Recipe photo'} draggable={false}
        style={{ transform: 'translate(' + crop.x * 100 + '%,' + crop.y * 100 + '%) scale(' + crop.zoom + ')' }}
        onPointerDown={event => {
          drag.current = { x: event.clientX, y: event.clientY }
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={event => {
          if (!drag.current) return
          const box = frame.current.getBoundingClientRect()
          move({ ...crop, x: crop.x + (event.clientX - drag.current.x) / box.width, y: crop.y + (event.clientY - drag.current.y) / box.height })
          drag.current = { x: event.clientX, y: event.clientY }
        }}
        onLostPointerCapture={() => { drag.current = null }} /> : <div>
        <strong>{nl ? 'Receptfoto' : 'Recipe photo'}</strong><small>4:3</small>
      </div>}
    </div>
    {src && <label className="recipe-editor__zoom">{nl ? 'Zoomen' : 'Zoom'}
      <input type="range" min="1" max="3" step=".05" value={crop.zoom} onChange={event => move({ ...crop, zoom: Number(event.target.value) })} />
    </label>}
    <div className="recipe-editor__photo-actions">
      <button type="button" className="recipe-editor__close" onClick={() => {
        if (!title.trim()) { document.getElementById('new-recipe-name')?.focus(); return }
        window.open('https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(title.trim()), '_blank', 'noopener,noreferrer')
      }}>{nl ? 'Zoek foto ↗' : 'Search photo ↗'}</button>
      <button type="button" className="recipe-editor__close" onClick={() => { setFile(null); setUrl(''); dialog.current.showModal() }}>
        {nl ? 'Foto toevoegen' : 'Add photo'}
      </button>
    </div>
    <dialog ref={dialog} className="recipe-editor__dialog">
      <h2>{nl ? 'Foto toevoegen' : 'Add photo'}</h2>
      <form onSubmit={event => {
        event.preventDefault()
        if (!file && !/^https?:\/\//i.test(url.trim())) return
        setCrop({ zoom: 1, x: 0, y: 0 })
        if (file) onFile(file)
        else onUrl(url.trim())
        dialog.current.close()
      }}>
        <label>{nl ? 'Kies een foto' : 'Choose a photo'}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={event => setFile(event.target.files[0] || null)} /></label>
        <label>{nl ? 'Fotolink' : 'Photo link'}<input type="url" value={url} onChange={event => setUrl(event.target.value)} placeholder="https://…" /></label>
        <div className="recipe-editor__switch">
          <button type="button" onClick={() => dialog.current.close()}>{nl ? 'Annuleren' : 'Cancel'}</button>
          <button type="submit">{nl ? 'Gebruik foto' : 'Use photo'}</button>
        </div>
      </form>
    </dialog>
  </div>
}
