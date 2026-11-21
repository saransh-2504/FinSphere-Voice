import { Injectable } from '@nestjs/common';

export type VoiceIntent =
  | 'credit_entry'
  | 'repayment_entry'
  | 'expense_entry'
  | 'income_entry'
  | 'partial_payment'       // e.g. "X took 423, gave 400, baaki 23"
  | 'balance_query'
  | 'collections_query'
  | 'expense_analysis'
  | 'customer_search'
  | 'invoice_creation'
  | 'transaction_correction'
  | 'reminder_draft'
  | 'financial_summary'
  | 'unknown';

export interface ExtractedFinancialIntent {
  intent: VoiceIntent;
  customerName?: string;
  amountMinor?: string;           // total amount
  paidAmountMinor?: string;       // amount actually paid (partial payment)
  pendingAmountMinor?: string;    // remaining balance (partial payment)
  correctedAmountMinor?: string;
  currency: string;
  transactionDate?: string;
  transactionDirection?: 'credit_given' | 'repayment_received' | 'expense' | 'income';
  confidence: { intent: number; customer: number; amount: number };
  requiresConfirmation: boolean;
  rawTranscript: string;
}

// ── Number word maps (Romanized + Devanagari) ────────────────────────────────
const NUMBER_WORDS: Record<string, number> = {
  ek: 1, do: 2, teen: 3, char: 4, paanch: 5, panch: 5,
  che: 6, saat: 7, aath: 8, nau: 9, das: 10,
  gyarah: 11, barah: 12, terah: 13, chaudah: 14, pandrah: 15,
  solah: 16, satrah: 17, atharah: 18, unnis: 19, bees: 20,
  एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5,
  छह: 6, सात: 7, आठ: 8, नौ: 9, दस: 10,
  ग्यारह: 11, बारह: 12, तेरह: 13, चौदह: 14, पंद्रह: 15,
  सोलह: 16, सत्रह: 17, अठारह: 18, उन्नीस: 19, बीस: 20,
};

const MULTIPLIER_WORDS: Record<string, number> = {
  sau: 100, hazaar: 1000, hazar: 1000, lakh: 100000, karod: 10000000, crore: 10000000,
  सौ: 100, हज़ार: 1000, हजार: 1000, लाख: 100000, करोड़: 10000000,
};

// ── Common non-name words to skip in name extraction ─────────────────────────
const NON_NAME_WORDS = new Set([
  // Devanagari
  'आज', 'कल', 'परसों', 'पैसे', 'रुपये', 'रुपए', 'हमें', 'मुझे', 'उसने', 'उसको',
  'इसने', 'इसको', 'यहाँ', 'वहाँ', 'अभी', 'सामान', 'माल', 'खाना', 'पानी',
  // Romanized lower-case — only skip obvious non-names
  'aaj', 'kal', 'paise', 'rupaye', 'humein', 'mujhe', 'usne', 'usko',
]);

/**
 * Deterministic rule-based extractor for Hindi / English / Hinglish financial
 * commands. Acts as backend safety-net — every extracted field is validated
 * before a draft is shown. requiresConfirmation is always true (PRD 5.2).
 */
@Injectable()
export class IntentExtractionService {
  extract(transcript: string): ExtractedFinancialIntent {
    const normalized = transcript.trim().toLowerCase();

    const customerName    = this.extractCustomerName(transcript);
    const direction       = this.extractDirection(normalized);
    const intent          = this.classifyIntent(normalized, direction);
    const partialAmounts  = this.extractPartialPayment(normalized);
    const amount          = partialAmounts?.total  ?? this.extractAmount(normalized);
    const correctedAmount = this.extractCorrectedAmount(normalized);

    return {
      intent,
      customerName,
      amountMinor:        amount          != null ? String(Math.round(amount * 100))          : undefined,
      paidAmountMinor:    partialAmounts  != null ? String(Math.round(partialAmounts.paid * 100))    : undefined,
      pendingAmountMinor: partialAmounts  != null ? String(Math.round(partialAmounts.pending * 100)) : undefined,
      correctedAmountMinor: correctedAmount != null ? String(Math.round(correctedAmount * 100)) : undefined,
      currency: 'INR',
      transactionDirection: direction,
      confidence: {
        intent:   intent !== 'unknown' ? 0.9 : 0.3,
        customer: customerName ? 0.85 : 0,
        amount:   amount != null ? 0.9 : 0,
      },
      requiresConfirmation: true,
      rawTranscript: transcript,
    };
  }

  // ── Amount extraction ───────────────────────────────────────────────────────

  private extractAmount(text: string): number | null {
    // Pattern 1: currency prefix + digits
    const prefixMatch = text.match(
      /(?:rs\.?\s*|rupay[ae]?\s*|rupees?\s*|रुपय[े]?\s*|रु\.?\s*|₹\s*)([\d,]+(?:\.\d+)?)/i,
    );
    if (prefixMatch) {
      const v = parseFloat(prefixMatch[1].replace(/,/g, ''));
      if (!isNaN(v) && v > 0) return v;
    }

    // Pattern 2: standalone digits
    const standaloneMatch = text.match(/\b([\d,]+(?:\.\d+)?)\b/);
    if (standaloneMatch) {
      const v = parseFloat(standaloneMatch[1].replace(/,/g, ''));
      if (!isNaN(v) && v > 0 && v < 100000000) return v;
    }

    // Pattern 3: word-based Hindi-English numbers
    return this.parseWordNumber(text);
  }

  private parseWordNumber(text: string): number | null {
    const tokens = text.split(/\s+/);
    let total = 0, found = false;
    for (let i = 0; i < tokens.length; i++) {
      const w  = tokens[i].replace(/[^a-z\u0900-\u097F]/g, '');
      const nw = (tokens[i + 1] ?? '').replace(/[^a-z\u0900-\u097F]/g, '');
      if (NUMBER_WORDS[w] !== undefined && MULTIPLIER_WORDS[nw] !== undefined) {
        total += NUMBER_WORDS[w] * MULTIPLIER_WORDS[nw]; found = true; i++;
      } else if (MULTIPLIER_WORDS[w] !== undefined) {
        total += MULTIPLIER_WORDS[w]; found = true;
      }
    }
    return found ? total : null;
  }

  /**
   * Partial payment: "X ne 423 ka maal liya, 400 diye, baaki 23"
   * Returns { total, paid, pending } or null if not a partial payment.
   * Heuristic: 3+ digits found AND a "baaki/remaining/baki" keyword present.
   */
  private extractPartialPayment(text: string): { total: number; paid: number; pending: number } | null {
    const hasPartialKeyword =
      /baaki|baki|bacha|remaining|pending|aur\s*dega|baad\s*mein|बाकी|बचा|शेष|आगे/.test(text);
    if (!hasPartialKeyword) return null;

    const nums = [...text.matchAll(/\b([\d,]+(?:\.\d+)?)\b/g)]
      .map(m => parseFloat(m[1].replace(/,/g, '')))
      .filter(v => !isNaN(v) && v > 0 && v < 100000000);

    if (nums.length < 2) return null;

    // Largest number = total goods value
    const total = Math.max(...nums);
    // Smallest number = pending balance OR paid amount
    const smallest = Math.min(...nums);
    const middle = nums.find(n => n !== total && n !== smallest) ?? null;

    if (middle !== null) {
      // Three numbers: total, paid, pending — figure out order
      // "took 423, gave 400, baaki 23"
      const paid    = nums.includes(total - smallest) ? total - smallest : middle;
      const pending = total - paid;
      return { total, paid, pending: pending > 0 ? pending : smallest };
    }

    // Two numbers: determine paid vs pending from context
    const isSmallestPending =
      /baaki|baki|bacha|बाकी|बचा|शेष/.test(text.slice(text.search(/\b\d/)));
    if (isSmallestPending) {
      return { total, paid: total - smallest, pending: smallest };
    }
    return { total, paid: smallest, pending: total - smallest };
  }

  private extractCorrectedAmount(text: string): number | null {
    const afterNeg = text.match(/(?:नहीं|nahi[n]?)\s+(?:रुपय[े]?\s*)?([\d,]+(?:\.\d+)?)/i);
    if (afterNeg) {
      const v = parseFloat(afterNeg[1].replace(/,/g, ''));
      if (!isNaN(v) && v > 0) return v;
    }
    const all = [...text.matchAll(/\b([\d,]+)\b/g)];
    if (all.length >= 2) {
      const v = parseFloat(all[all.length - 1][1].replace(/,/g, ''));
      if (!isNaN(v) && v > 0 && v < 100000000) return v;
    }
    return null;
  }

  // ── Customer name extraction ────────────────────────────────────────────────

  private extractCustomerName(text: string): string | undefined {
    // ── Romanized: capitalized name + postposition ──────────────────────────
    // Handles: "Ramesh ko", "Anish ne", "Priya ka", "Suresh se"
    // Also handles lowercase input from browser (e.g. "ramesh ko") by checking
    // any word (not just Title Case) followed by a Hindi/English postposition
    const postpositions = '(?:ko|ne|ka|ki|se|ke|wala|wali)';

    // Try Title Case first (most reliable)
    const titled = text.match(new RegExp(`\\b([A-Z][a-zA-Z]{1,15})\\s+${postpositions}\\b`));
    if (titled) return titled[1];

    // Try any word before postposition (lowercase — common from browser STT)
    const lowercase = text.match(new RegExp(`\\b([a-zA-Z]{2,15})\\s+${postpositions}\\b`));
    if (lowercase) {
      const candidate = lowercase[1];
      // Skip common Hindi words that aren't names
      const skipWords = new Set([
        'aaj', 'kal', 'woh', 'yeh', 'iss', 'usse', 'humne', 'maine',
        'kuch', 'sab', 'zyada', 'kam', 'ek', 'do', 'teen', 'char',
        'paanch', 'das', 'sau', 'hazar', 'lakh', 'udhaar', 'udhari',
        'paise', 'rupaye', 'maal', 'saman', 'khana', 'din', 'roz',
      ]);
      if (!skipWords.has(candidate.toLowerCase())) {
        // Capitalize first letter for display
        return candidate.charAt(0).toUpperCase() + candidate.slice(1);
      }
    }

    // ── Devanagari: word before को/ने/का/की/से/के ──────────────────────────
    const devPost = '(?:को|ने|का|की|से|के|वाला|वाली)';
    const devMatch = text.match(new RegExp(`([\\u0900-\\u097F]{2,10})\\s+${devPost}\\b`));
    if (devMatch && !NON_NAME_WORDS.has(devMatch[1])) {
      return devMatch[1];
    }

    return undefined;
  }

  // ── Direction classification ────────────────────────────────────────────────

  private extractDirection(
    text: string,
  ): 'credit_given' | 'repayment_received' | 'expense' | 'income' | undefined {

    // ── Repayment (most specific — check first) ───────────────────────────
    if (
      /wapas|wapis|repay|lauta|lautay|bhej\s*diya|payment\s*mila|paid\s*back/i.test(text) ||
      /वापस|लौटा|मिले|मिला|आए|आया|चुका/.test(text)
    ) return 'repayment_received';

    // ── Sale / Income ─────────────────────────────────────────────────────
    // "becha", "sale hua", "bikri", "income", "maal becha", "aaj ki bikri"
    // "X ne 423 ka maal liya" is credit, NOT income — handled below
    if (
      /\bsale\b|income|aamdani|bikri|bech[ae]?\b|earn|profit|aaj\s*ki\s*kamai/i.test(text) ||
      /बिक्री|बेचा|बेची|कमाई|आमदनी|मुनाफा|आज\s*की\s*बिक्री/.test(text)
    ) return 'income';

    // ── Expense ───────────────────────────────────────────────────────────
    if (
      /kharch[ae]?|expense|kharcha|kharchi|spend|spent|khareed|purchase/i.test(text) ||
      /खर्च|खरीद|खर्चा/.test(text)
    ) return 'expense';

    // ── Credit given ─────────────────────────────────────────────────────
    // "udhaar diya", "maal liya", "le gaya", "liya", "diya", "dene"
    // Also: "X ne maal liya aur 23 baaki" (partial — still credit_given)
    if (
      /udha+r+i?|credit|le\s*gaya|maal\s*liya|dene|liya\b|diya\b|diye\b/i.test(text) ||
      /उधार|उधारी|उधर|दिया|दिए|लिया|ले\s*गया/.test(text)
    ) return 'credit_given';

    return undefined;
  }

  // ── Intent classification ───────────────────────────────────────────────────

  private classifyIntent(
    text: string,
    direction: ReturnType<IntentExtractionService['extractDirection']>,
  ): VoiceIntent {

    // ── Correction (highest priority) ────────────────────────────────────
    if (
      /nahi[n]?\s+\d|नहीं\s+\d|\d\s+नहीं|\d\s+nahi[n]?/i.test(text) ||
      /\bgalat\b|correction|correct\s*karo|sahi\s*karo|change\s*karo/i.test(text) ||
      /गलत|सुधार|सही\s*करो|बदलो/.test(text) ||
      /are\s+(woh|yeh|voh|wo)\b|अरे\s+(वह|यह|वो)\b/.test(text)
    ) return 'transaction_correction';

    // ── Partial payment ───────────────────────────────────────────────────
    if (/baaki|baki|bacha|remaining|pending|aur\s*dega|baad\s*mein|बाकी|बचा|शेष/.test(text)) {
      const nums = [...text.matchAll(/\b[\d,]+\b/g)];
      if (nums.length >= 2) return 'partial_payment';
    }

    // ── Queries ───────────────────────────────────────────────────────────
    if (/baaki|outstanding|pending|बाकी|बकाया/.test(text) && /kitna|total|कितना|टोटल/.test(text)) {
      return /payment|collection|कलेक्शन/.test(text) ? 'collections_query' : 'balance_query';
    }
    if (/sabse zyada|most|expense analysis|kharcha kahan|सबसे ज़्यादा/.test(text)) return 'expense_analysis';
    if (/\bbill\b|\binvoice\b|बिल|इनवॉइस/.test(text)) return 'invoice_creation';
    if (/reminder|yaad dila|रिमाइंडर|याद दिला/.test(text)) return 'reminder_draft';
    if (/summary|business summary|सारांश|समरी/.test(text)) return 'financial_summary';
    if (/history|dikhao|पुरानी|दिखाओ/.test(text)) return 'customer_search';

    // ── Transaction from direction ────────────────────────────────────────
    if (direction === 'credit_given')       return 'credit_entry';
    if (direction === 'repayment_received') return 'repayment_entry';
    if (direction === 'expense')            return 'expense_entry';
    if (direction === 'income')             return 'income_entry';

    return 'unknown';
  }
}
