import { describe, expect, it } from 'vitest';
import { detectColumnKind, detectGstField, parseCsvText, SAMPLE_PURCHASE_REGISTER_CSV } from '../fileParser';
import { formatDeltaINR, formatFileSize, formatINR, isValidGstin } from '../format';
import {
  clearWorkspaceSelection,
  loadWorkspaceSelection,
  saveWorkspaceSelection,
} from '../storage';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
  };
}

describe('format utilities', () => {
  it('formats Indian currency using lakh/crore grouping', () => {
    expect(formatINR(1234567.5)).toBe('₹12,34,567.50');
    expect(formatINR(0)).toBe('₹0.00');
  });

  it('formats positive, negative, and zero deltas cleanly', () => {
    expect(formatDeltaINR(540)).toBe('+₹540.00');
    expect(formatDeltaINR(-97200)).toBe('-₹97,200.00');
    expect(formatDeltaINR(0)).toBe('₹0.00');
  });

  it('validates 15-character Indian GSTINs', () => {
    expect(isValidGstin('27AABCS8421M1Z5')).toBe(true);
    expect(isValidGstin('29aadcs4512b1z8')).toBe(true);
    expect(isValidGstin('INVALID')).toBe(false);
    expect(isValidGstin('27AABCS8421M1X5')).toBe(false);
  });

  it('formats file sizes accurately', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
  });
});

describe('localStorage workspace persistence', () => {
  const validGstins = ['mh-27', 'ka-29', 'gj-24'];
  const validPeriods = ['112026', '102026'];

  it('persists and restores valid selection', () => {
    const store = createMemoryStorage();
    saveWorkspaceSelection({ gstinId: 'ka-29', periodId: '102026' }, store);
    expect(loadWorkspaceSelection(validGstins, validPeriods, store)).toEqual({
      gstinId: 'ka-29',
      periodId: '102026',
    });
  });

  it('falls back safely when stored values are missing or invalid', () => {
    const store = createMemoryStorage();
    saveWorkspaceSelection({ gstinId: 'deleted-id', periodId: '999999' }, store);
    expect(loadWorkspaceSelection(validGstins, validPeriods, store)).toEqual({
      gstinId: 'mh-27',
      periodId: '112026',
    });

    clearWorkspaceSelection(store);
    expect(loadWorkspaceSelection(validGstins, validPeriods, store)).toEqual({
      gstinId: 'mh-27',
      periodId: '112026',
    });
  });
});

describe('file parser & GST column detection', () => {
  it('detects common GST column headers and value kinds', () => {
    expect(detectGstField('Supplier GSTIN')).toBe('Supplier GSTIN');
    expect(detectGstField('Taxable Value')).toBe('Taxable Value');
    expect(detectColumnKind('Supplier GSTIN', ['27AABCK8921F1Z4'])).toBe('gstin');
    expect(detectColumnKind('IGST', ['37800.00'])).toBe('currency');
    expect(detectColumnKind('Invoice No.', ['KPC/26-27/1184'])).toBe('invoice');
  });

  it('parses sample purchase register CSV rows completely', () => {
    const dataset = parseCsvText(SAMPLE_PURCHASE_REGISTER_CSV, {
      fileName: 'sample.csv',
      fileSizeBytes: SAMPLE_PURCHASE_REGISTER_CSV.length,
      sourceType: 'auto',
    });

    expect(dataset.rows.length).toBe(12);
    expect(dataset.headers).toContain('Supplier GSTIN');
    expect(dataset.sourceType).toBe('purchase-register');
  });

  it('rejects empty CSV input with a clear error', () => {
    expect(() =>
      parseCsvText('   ', {
        fileName: 'empty.csv',
        fileSizeBytes: 0,
        sourceType: 'auto',
      }),
    ).toThrow(/empty/i);
  });
});
