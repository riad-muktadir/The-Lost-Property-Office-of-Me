import { getAllMediaBlobs, loadGameSnapshot } from '../db/indexedDb';

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode blob'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

export async function exportAllDataAsJson(userId?: string): Promise<void> {
  const [snapshot, mediaBlobs] = await Promise.all([
    loadGameSnapshot(userId),
    getAllMediaBlobs(userId),
  ]);

  const encodedMedia = await Promise.all(
    mediaBlobs.map(async (item) => ({
      id: item.id,
      kind: item.kind,
      mimeType: item.mimeType,
      createdAt: item.createdAt,
      dataUrl: await blobToBase64(item.blob),
    }))
  );

  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'The Lost Property Office of Me',
    ...snapshot,
    media: encodedMedia,
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lost-property-office-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
