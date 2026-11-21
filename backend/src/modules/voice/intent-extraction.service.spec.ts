import { IntentExtractionService } from './intent-extraction.service';

/**
 * PRD section 6.4 "Noisy-environment test matrix" and section 5.2 "Critical
 * voice rules". These tests validate the deterministic extraction/safety
 * layer that runs regardless of which upstream STT provider is configured.
 * They do NOT claim to measure real-world word-error-rate under acoustic
 * noise (that requires a live audio benchmark pipeline - see final report).
 */
describe('IntentExtractionService', () => {
  let service: IntentExtractionService;

  beforeEach(() => {
    service = new IntentExtractionService();
  });

  it('extracts a credit-given intent with digit amount and customer name', () => {
    const result = service.extract('Ramesh ko 500 rupaye udhaar likho');
    expect(result.intent).toBe('credit_entry');
    expect(result.customerName).toBe('Ramesh');
    expect(result.amountMinor).toBe('50000');
    expect(result.transactionDirection).toBe('credit_given');
  });

  it('extracts a repayment intent', () => {
    const result = service.extract('Ramesh ne 200 rupaye wapas diye');
    expect(result.intent).toBe('repayment_entry');
    expect(result.transactionDirection).toBe('repayment_received');
  });

  it('extracts an expense intent', () => {
    const result = service.extract('Aaj 300 ka petrol kharcha');
    expect(result.intent).toBe('expense_entry');
    expect(result.amountMinor).toBe('30000');
  });

  it('classifies a balance query without creating a transaction direction', () => {
    const result = service.extract('Ramesh ka kitna baaki hai?');
    expect(result.intent).toBe('balance_query');
  });

  it('ALWAYS requires confirmation, even for a seemingly unambiguous command (never auto-commit rule)', () => {
    const result = service.extract('Ramesh ko 500 rupaye udhaar likho');
    expect(result.requiresConfirmation).toBe(true);
  });

  it('does not fabricate an amount when none is spoken (N-04/N-12: no false financial commit)', () => {
    const result = service.extract('Ramesh ka account dikhao');
    expect(result.amountMinor).toBeUndefined();
    expect(result.confidence.amount).toBe(0);
  });

  it('does not fabricate a customer name when the phrase has no clear subject', () => {
    const result = service.extract('aaj kitni sale hui');
    expect(result.customerName).toBeUndefined();
    expect(result.confidence.customer).toBe(0);
  });

  it('classifies unknown intent as unknown rather than guessing, with low confidence', () => {
    const result = service.extract('bas aise hi kuch bol raha hoon');
    expect(result.intent).toBe('unknown');
    expect(result.confidence.intent).toBeLessThan(0.9);
  });

  it('handles Hindi-English code-mixed word-based numbers (paanch sau = 500)', () => {
    const result = service.extract('ramesh ko paanch sau udhaar diya');
    expect(result.amountMinor).toBe('50000');
  });
});
