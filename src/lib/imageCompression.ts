import imageCompression from 'browser-image-compression'

export interface PreparedAttachmentResult {
  file: File
  originalSize: number
  finalSize: number
  wasCompressed: boolean
}

const MAX_SIZE_MB = 0.8
const MAX_DIMENSION = 1600

export async function prepareAttachment(file: File): Promise<PreparedAttachmentResult> {
  const originalSize = file.size

  if (!file.type.startsWith('image/')) {
    return {
      file,
      originalSize,
      finalSize: file.size,
      wasCompressed: false,
    }
  }

  try {
    const compressedBlob = await imageCompression(file, {
      maxSizeMB: MAX_SIZE_MB,
      maxWidthOrHeight: MAX_DIMENSION,
      useWebWorker: true,
    })

    const compressedFile = new File([compressedBlob], file.name, {
      type: compressedBlob.type || file.type,
      lastModified: Date.now(),
    })

    return {
      file: compressedFile,
      originalSize,
      finalSize: compressedFile.size,
      wasCompressed: compressedFile.size < originalSize,
    }
  } catch {
    return {
      file,
      originalSize,
      finalSize: file.size,
      wasCompressed: false,
    }
  }
}
