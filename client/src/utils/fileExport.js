import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.readAsDataURL(blob);
  });
}

function triggerWebDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function saveAndShareBlob(blob, filename, title = 'Exported File') {
  if (Capacitor.isNativePlatform()) {
    const base64Data = await blobToBase64(blob);
    const written = await Filesystem.writeFile({
      path: filename,
      data: base64Data,
      directory: Directory.Cache
    });
    await Share.share({
      title,
      url: written.uri,
      dialogTitle: `Save or share ${filename}`
    });
    return;
  }
  triggerWebDownload(blob, filename);
}

export async function saveAndShareText(text, filename, mimeType = 'text/plain;charset=utf-8;', title = 'Export') {
  const blob = new Blob([text], { type: mimeType });
  return saveAndShareBlob(blob, filename, title);
}

export async function saveAndShareBase64(base64OrDataUrl, filename, mimeType = 'application/octet-stream', title = 'Download') {
  const commaIdx = base64OrDataUrl.indexOf(',');
  const cleanBase64 = commaIdx >= 0 ? base64OrDataUrl.slice(commaIdx + 1) : base64OrDataUrl;

  if (Capacitor.isNativePlatform()) {
    const written = await Filesystem.writeFile({
      path: filename,
      data: cleanBase64,
      directory: Directory.Cache
    });
    await Share.share({
      title,
      url: written.uri,
      dialogTitle: `Save or share ${filename}`
    });
    return;
  }

  const byteChars = atob(cleanBase64);
  const byteNumbers = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) {
    byteNumbers[i] = byteChars.charCodeAt(i);
  }
  const blob = new Blob([new Uint8Array(byteNumbers)], { type: mimeType });
  triggerWebDownload(blob, filename);
}
