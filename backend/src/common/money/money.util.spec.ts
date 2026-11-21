import {
  toMinorUnits,
  fromMinorUnits,
  addMinor,
  subtractMinor,
  InvalidMoneyInputError,
  serializeBigInts,
} from './money.util';

describe('money.util', () => {
  describe('toMinorUnits', () => {
    it('converts whole rupee amounts to paise', () => {
      expect(toMinorUnits('500', 'INR')).toBe(50000n);
      expect(toMinorUnits(1000, 'INR')).toBe(100000n);
    });

    it('converts decimal rupee amounts to paise exactly', () => {
      expect(toMinorUnits('500.50', 'INR')).toBe(50050n);
      expect(toMinorUnits('0.01', 'INR')).toBe(1n);
    });

    it('rejects excess precision instead of rounding silently', () => {
      expect(() => toMinorUnits('500.555', 'INR')).toThrow(InvalidMoneyInputError);
    });

    it('rejects non-numeric input', () => {
      expect(() => toMinorUnits('abc', 'INR')).toThrow(InvalidMoneyInputError);
      expect(() => toMinorUnits('1e5', 'INR')).toThrow(InvalidMoneyInputError);
    });

    it('handles negative amounts for reversals/adjustments', () => {
      expect(toMinorUnits('-500', 'INR')).toBe(-50000n);
    });
  });

  describe('fromMinorUnits', () => {
    it('renders paise back into decimal rupee strings', () => {
      expect(fromMinorUnits(50000n, 'INR')).toBe('500.00');
      expect(fromMinorUnits(50050n, 'INR')).toBe('500.50');
      expect(fromMinorUnits(1n, 'INR')).toBe('0.01');
    });

    it('renders negative values correctly', () => {
      expect(fromMinorUnits(-50000n, 'INR')).toBe('-500.00');
    });
  });

  describe('round-trip and the PRD worked example', () => {
    it('matches the PRD example: 1000 + 500 - 300 = 1200', () => {
      let balance = toMinorUnits('1000');
      balance = addMinor(balance, toMinorUnits('500'));
      balance = subtractMinor(balance, toMinorUnits('300'));
      expect(fromMinorUnits(balance)).toBe('1200.00');
    });
  });

  describe('serializeBigInts', () => {
    it('converts nested bigints to strings for JSON transport', () => {
      const input = {
        amountMinor: 50000n,
        nested: { list: [1n, 2n], label: 'x' },
      };
      expect(serializeBigInts(input)).toEqual({
        amountMinor: '50000',
        nested: { list: ['1', '2'], label: 'x' },
      });
    });
  });
});
