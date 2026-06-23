/**
 * Normalizes various file input types (path strings, Blobs, Buffers, objects) into standard Blobs with filenames.
 * Works seamlessly in both Node.js and browser environments.
 */
export async function prepareUploadFiles(files: UploadFile[]): Promise<{ blob: Blob; name: string }[]> {
  const prepared: { blob: Blob; name: string }[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];

    if (typeof file === 'string') {
      if (typeof window !== 'undefined') {
        throw new Error('Local file paths are only supported in Node.js environments. Please pass a File or Blob in the browser.');
      }
      try {
        // Using a dynamic import for fs/path to prevent frontend bundlers from failing at build time
        const fs = await import('fs');
        const path = await import('path');

        const buffer = fs.readFileSync(file);
        const name = path.basename(file);
        const ext = path.extname(file).toLowerCase();

        let type = 'application/octet-stream';
        if (ext === '.jpg' || ext === '.jpeg') type = 'image/jpeg';
        else if (ext === '.png') type = 'image/png';
        else if (ext === '.webp') type = 'image/webp';
        else if (ext === '.gif') type = 'image/gif';

        const blob = new Blob([new Uint8Array(buffer)], { type });
        prepared.push({ blob, name });
      } catch (err) {
        throw new Error(`Failed to load file at path "${file}": ${(err as Error).message}`);
      }
    } else if (file instanceof Blob) {
      const name = (file as any).name || `file_${i}`;
      prepared.push({ blob: file, name });
    } else if (typeof Buffer !== 'undefined' && Buffer.isBuffer(file)) {
      const blob = new Blob([new Uint8Array(file)], { type: 'application/octet-stream' });
      prepared.push({ blob, name: `file_${i}` });
    } else if (file && typeof file === 'object' && 'data' in file && 'name' in file) {
      const data = file.data;
      let blob: Blob;
      if (data instanceof Blob) {
        blob = data;
      } else {
        const binData = data instanceof ArrayBuffer ? new Uint8Array(data) : new Uint8Array(data as any);
        blob = new Blob([binData], { type: file.type || 'application/octet-stream' });
      }
      prepared.push({ blob, name: file.name });
    } else {
      throw new Error(`Unsupported file type at index ${i}. Expected string (filepath), Blob, Buffer, or custom file object.`);
    }
  }

  return prepared;
}

export type UploadFile =
  | string
  | Blob
  | Buffer
  | { data: Buffer | Blob | ArrayBuffer; name: string; type?: string };

