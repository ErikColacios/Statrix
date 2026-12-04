// Compresses an image in the browser before uploading it, so photos taken with a phone (5-15 MB, 8000px)
// are uploaded as small images (a few hundred KB). Only for client components: it uses the canvas of the browser.
// The server still validates and processes the image with sharp, this is only to make the upload possible and fast.

const QUALITY = 0.85

/**
 * Resizes the image so it fits inside maxWidth x maxHeight (keeping its proportions, never enlarging it)
 * and converts it to WebP (or JPEG if the browser can't create WebP images).
 * Throws an error if the browser can't read the image (for example a HEIC file in Chrome).
 * @param file Image selected by the user
 * @param maxWidth Max width of the result, in pixels
 * @param maxHeight Max height of the result, in pixels
 */
export default async function compressImage(file: File, maxWidth: number, maxHeight: number): Promise<File> {
    const image = await loadImage(file)

    // Scale to fit inside the max size. Math.min(1, ...) so small images are not enlarged
    const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height)
    const width = Math.round(image.width * scale)
    const height = Math.round(image.height * scale)

    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext("2d")
    if (!context) throw new Error("The browser can't process images")

    context.imageSmoothingQuality = "high"
    context.drawImage(image.source, 0, 0, width, height)

    // WebP keeps the transparency of PNG images. Old Safari versions can't create WebP and return a PNG instead,
    // in that case we use JPEG (with a dark background, because JPEG has no transparency)
    let blob = await canvasToBlob(canvas, "image/webp")
    if (!blob || blob.type !== "image/webp") {
        context.globalCompositeOperation = "destination-over"
        context.fillStyle = "#18181b"
        context.fillRect(0, 0, width, height)
        blob = await canvasToBlob(canvas, "image/jpeg")
    }
    if (!blob) throw new Error("The image could not be compressed")

    image.close()

    const extension = blob.type === "image/webp" ? "webp" : "jpg"
    const name = file.name.replace(/\.[^.]+$/, "") + "." + extension
    return new File([blob], name, { type: blob.type })
}

/**
 * Reads the image file. The orientation of the photo (EXIF) is applied, so phone photos are not rotated.
 */
async function loadImage(file: File): Promise<{ source: CanvasImageSource, width: number, height: number, close: () => void }> {
    // createImageBitmap is the fastest way, and the option applies the orientation of the photo
    if (typeof createImageBitmap === "function") {
        try {
            const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })
            return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() }
        } catch {
            // Some browsers don't support the option, we try with an <img> below
        }
    }

    // <img> also applies the orientation of the photo in current browsers
    const url = URL.createObjectURL(file)
    try {
        const img = new Image()
        img.src = url
        await img.decode()
        return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => {} }
    } finally {
        URL.revokeObjectURL(url)
    }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
    return new Promise(resolve => canvas.toBlob(resolve, type, QUALITY))
}
