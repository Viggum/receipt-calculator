import { describe, expect, it } from 'vitest';
import { receiptFromClipboard, type PastedItem } from './clipboard.ts';

const item = (...types: string[]): PastedItem => ({ types, getType: async (type) => new Blob([type], { type }) });

describe('receiptFromClipboard', () => {
  it('takes the image also when text comes with it', async () => {
    const file = await receiptFromClipboard([item('text/plain'), item('text/html', 'image/png')]);
    expect(file?.type).toBe('image/png');
    expect(await file?.text()).toBe('image/png');
  });

  it('takes a PDF', async () => {
    expect((await receiptFromClipboard([item('application/pdf')]))?.type).toBe('application/pdf');
  });

  it('gives null when there is no image or PDF', async () => {
    expect(await receiptFromClipboard([])).toBeNull();
    expect(await receiptFromClipboard([item('text/plain', 'text/html'), item('image/svg+xml')])).toBeNull();
  });
});
