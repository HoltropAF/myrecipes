export async function cropRecipePhoto(source, { zoom, x, y }) {
  // A URL may only be cropped if the host lets the browser read the pixels.
  const objectUrl = typeof source !== 'string' ? URL.createObjectURL(source) : null
  try {
    const image = new Image()
    if (!objectUrl && /^https?:/i.test(source)) image.crossOrigin = 'anonymous'
    image.src = objectUrl || source
    try { await image.decode() } catch {
      throw new Error('This photo cannot be cropped from its link. Upload the image file to crop it, or reset Zoom to save the original link.')
    }
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 900
    const cover = Math.max(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight) * zoom
    const width = image.naturalWidth * cover, height = image.naturalHeight * cover
    canvas.getContext('2d').drawImage(image, (canvas.width - width) / 2 + x * canvas.width, (canvas.height - height) / 2 + y * canvas.height, width, height)
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9))
    if (!blob) throw new Error('Could not crop the photo.')
    return new File([blob], 'recipe-photo.jpg', { type: blob.type })
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl)
  }
}
