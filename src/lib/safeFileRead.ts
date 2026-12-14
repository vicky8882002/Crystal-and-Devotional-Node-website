/**
 * Resilient file-reading utilities for browser File inputs.
 * Prevents opaque "Failed to read file" DOMExceptions across Safari, Chrome,
 * and mobile WebViews by validating file state, trying native Blob/File APIs,
 * and falling back to ArrayBuffer / FileReader with actionable errors.
 */

export async function readFileAsTextSafe(file: File, maxMb = 15): Promise<string> {
  if (!file) {
    throw new Error('No file was selected. Please pick a valid file and try again.');
  }
  if (file.size === 0) {
    throw new Error(`"${file.name || 'Selected file'}" is empty (0 bytes).`);
  }
  const maxBytes = maxMb * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(
      `"${file.name || 'File'}" is ${(file.size / (1024 * 1024)).toFixed(1)} MB, which exceeds the ${maxMb} MB upload limit.`
    );
  }

  // Primary: native Blob.text()
  if (typeof file.text === 'function') {
    try {
      const text = await file.text();
      if (typeof text === 'string') return text;
    } catch {
      // Fall through to ArrayBuffer / FileReader fallback
    }
  }

  // Secondary: ArrayBuffer + TextDecoder
  if (typeof file.arrayBuffer === 'function') {
    try {
      const buffer = await file.arrayBuffer();
      return new TextDecoder('utf-8', { fatal: false }).decode(buffer);
    } catch {
      // Fall through to FileReader
    }
  }

  // Tertiary: FileReader wrapped in Blob slice
  return new Promise<string>((resolve, reject) => {
    try {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => {
        const msg = reader.error?.message || 'Browser could not read the selected file.';
        reject(new Error(`Unable to read "${file.name || 'file'}": ${msg}. Re-save locally or grant browser file access.`));
      };
      reader.onabort = () => {
        reject(new Error(`Reading "${file.name || 'file'}" was interrupted. Please try again.`));
      };
      const slice = file.slice(0, file.size, file.type || 'text/plain');
      reader.readAsText(slice);
    } catch (err) {
      reject(
        new Error(
          err instanceof Error && err.message
            ? err.message
            : `Unable to read "${file.name || 'file'}". Please verify the file is not cloud-locked.`
        )
      );
    }
  });
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + chunkSize)));
  }
  return btoa(parts.join(''));
}

export async function readFileAsDataUrlSafe(file: File, maxMb = 20): Promise<string> {
  if (!file) {
    throw new Error('No file was selected. Please pick a valid file and try again.');
  }
  if (file.size === 0) {
    throw new Error(`"${file.name || 'Selected file'}" is empty (0 bytes).`);
  }
  const maxBytes = maxMb * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(
      `"${file.name || 'File'}" is ${(file.size / (1024 * 1024)).toFixed(1)} MB, which exceeds the ${maxMb} MB limit.`
    );
  }

  // Primary: FileReader on a detached slice (avoids stale file handle lock on Android/Safari)
  const tryFileReader = () =>
    new Promise<string>((resolve, reject) => {
      try {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result;
          if (typeof result === 'string' && result.length > 0) {
            resolve(result);
          } else {
            reject(new Error('File reader returned empty data.'));
          }
        };
        reader.onerror = () => {
          reject(new Error(reader.error?.message || 'FileReader failed to read file.'));
        };
        reader.onabort = () => {
          reject(new Error('File reading was aborted.'));
        };
        const blob = file.slice(0, file.size, file.type || 'application/octet-stream');
        reader.readAsDataURL(blob);
      } catch (err) {
        reject(err instanceof Error ? err : new Error('FileReader initialization error.'));
      }
    });

  try {
    return await tryFileReader();
  } catch (readerErr) {
    // Fallback: arrayBuffer() -> base64 Data URL
    if (typeof file.arrayBuffer === 'function') {
      try {
        const buffer = await file.arrayBuffer();
        const mime = file.type || 'application/octet-stream';
        const base64 = arrayBufferToBase64(buffer);
        return `data:${mime};base64,${base64}`;
      } catch {
        // Fall through to descriptive error
      }
    }
    const reason = readerErr instanceof Error ? readerErr.message : 'Unknown read error';
    throw new Error(
      `Unable to upload "${file.name || 'file'}": ${reason}. If the file is stored in cloud sync (iCloud/Drive), download it to your device first.`
    );
  }
}
