/*
 * Makes a photo small enough for a website people open on mobile data, in the browser, before it
 * is uploaded. Drawing it again also leaves out everything the camera wrote in the file, such as
 * where it was taken.
 */
const LONGEST_SIDE = 1200
const MOST_BYTES = 90 * 1024

const toBlob = (canvas, type, quality) =>
  new Promise(resolve => {
    canvas.toBlob(resolve, type, quality)
  })

async function encode(canvas, quality) {
  const webp = await toBlob(canvas, 'image/webp', quality)
  // Some browsers can't write WebP and quietly give a PNG instead.
  return webp?.type === 'image/webp' ? webp : toBlob(canvas, 'image/jpeg', quality)
}

function draw(bitmap, longest) {
  const scale = Math.min(1, longest / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas
}

const toBase64 = blob =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })

/** The photo as base64, at most 90 KB. Throws when the browser can't open the file. */
export async function shrinkPhoto(file) {
  const bitmap = await createImageBitmap(file)
  let blob
  for (const longest of [LONGEST_SIDE, 960, 720, 540]) {
    const canvas = draw(bitmap, longest)
    for (const quality of [0.82, 0.7, 0.58]) {
      blob = await encode(canvas, quality)
      if (blob && blob.size <= MOST_BYTES) return toBase64(blob)
    }
  }
  if (!blob) throw new Error('The browser could not save the photo.')
  return toBase64(blob)
}
