import { useState } from 'react';

/** Pure state rule: an image is usable unless this exact URL has failed. A new URL resets it. */
export function imageUsable(url: string | null, failedUrl: string | null): boolean {
  return url !== null && url !== failedUrl;
}

/** Tracks load failure per URL. `ok` is false for no URL or after an error; changing the URL resets it. */
export function useImageOk(url: string | null) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  return {
    ok: imageUsable(url, failedUrl),
    onError: () => setFailedUrl(url),
    /** A 200 that decodes to nothing (zero width) counts as failed. */
    onLoad: (e: { currentTarget: { naturalWidth: number } }) => {
      if (e.currentTarget.naturalWidth === 0) setFailedUrl(url);
    },
  };
}
