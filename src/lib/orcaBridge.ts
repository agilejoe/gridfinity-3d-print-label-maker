/**
 * Optional bridge to OrcaSlicer 2.5+ Python plugin host (window.orca).
 * When running in a standard web browser, these helpers return false / no-op
 * so the exact same app works standalone and inside OrcaSlicer.
 */

export interface OrcaHostMessage {
  type: 'saved' | 'save_failed' | 'host_info';
  filename?: string;
  path?: string;
  opened?: boolean;
  error?: string;
  version?: string;
}

interface OrcaWebBridge {
  postMessage: (msg: unknown) => void;
  onMessage?: (cb: (msg: OrcaHostMessage) => void) => void;
}

function getOrcaBridge(): OrcaWebBridge | null {
  if (typeof window === 'undefined') return null;
  const candidate = (window as unknown as { orca?: OrcaWebBridge }).orca;
  if (candidate && typeof candidate.postMessage === 'function') {
    return candidate;
  }
  return null;
}

export function isRunningInOrcaSlicer(): boolean {
  return getOrcaBridge() !== null;
}

export function onOrcaMessage(handler: (msg: OrcaHostMessage) => void): () => void {
  const bridge = getOrcaBridge();
  if (!bridge || typeof bridge.onMessage !== 'function') {
    return () => {};
  }
  bridge.onMessage(handler);
  return () => {};
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(reader.error ?? new Error('Failed to encode file'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Sends a generated 3MF or STL blob to the OrcaSlicer Python host to save to disk
 * (and optionally open directly in OrcaSlicer). Returns false if not in OrcaSlicer.
 */
export async function sendFileToOrcaHost(
  blob: Blob,
  filename: string,
  format: '3mf' | 'stl',
  openInOrca = true
): Promise<boolean> {
  const bridge = getOrcaBridge();
  if (!bridge) return false;

  const dataBase64 = await blobToBase64(blob);
  bridge.postMessage({
    type: 'save_file',
    filename,
    format,
    dataBase64,
    openInOrca,
  });
  return true;
}

/** Ask OrcaSlicer Python host to open the hardcoded Buy Me a Coffee URL in the system browser. */
export function openSupportLinkInOrca(): boolean {
  const bridge = getOrcaBridge();
  if (!bridge) return false;
  bridge.postMessage({ type: 'open_support' });
  return true;
}
