/**
 * A receipt pasted from the clipboard (VR-01, user's request 30.12.2026). The clipboard is
 * read only from the user's tap, and the image stays in memory like a chosen file (TS-03).
 */

/** The part of ClipboardItem used here. */
export type PastedItem = Pick<ClipboardItem, 'types' | 'getType'>;

/** An SVG is not a photo of a receipt, and it cannot be decoded everywhere. */
const isReceiptType = (type: string): boolean => type === 'application/pdf' || (type.startsWith('image/') && type !== 'image/svg+xml');

/** The first image or PDF as a file; null when the clipboard has neither. */
export async function receiptFromClipboard(items: readonly PastedItem[]): Promise<File | null> {
  for (const item of items) {
    const type = item.types.find(isReceiptType);
    if (type !== undefined) return new File([await item.getType(type)], 'leikepöytä', { type });
  }
  return null;
}
