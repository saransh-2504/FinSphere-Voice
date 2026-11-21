import { describe, it, expect } from 'vitest';
import { formatMinorAmount } from './utils';

/**
 * The frontend NEVER computes financial values - it only formats exact
 * minor-unit strings returned by the backend (PRD section 5 "Financial
 * calculations must never depend on browser-side arithmetic"). This test
 * guards that the display formatting matches the backend's paise
 * convention exactly.
 */
describe('formatMinorAmount', () => {
  it('formats whole-rupee minor units correctly', () => {
    expect(formatMinorAmount('50000')).toBe('₹500.00');
  });

  it('formats paise-level minor units correctly', () => {
    expect(formatMinorAmount('50050')).toBe('₹500.50');
  });

  it('formats zero correctly', () => {
    expect(formatMinorAmount('0')).toBe('₹0.00');
  });
});
