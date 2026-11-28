import type { LedgerItem, TransactionType } from './supabase';

export interface ParsedTransaction {
  customerName: string;
  items: LedgerItem[];
  totalAmount: number;
  type: TransactionType;
}

const CREDIT_KEYWORDS = [
  'credit', 'udhar', 'udhaar', 'udha', 'उधार', 'উধার', 'देना', 'বাকি',
  'on credit', 'book', 'add to', "chacha's credit", "chacha credit",
];

const CASH_KEYWORDS = [
  'cash', 'naagd', 'nagad', 'नगद', 'নগদ', 'cash sale', 'sold', 'beach', 'बेच', 'বিক্রি',
];

function normalize(text: string): string {
  return text.toLowerCase().trim();
}

function detectType(lower: string): TransactionType {
  if (CASH_KEYWORDS.some((k) => lower.includes(k))) return 'cash';
  if (CREDIT_KEYWORDS.some((k) => lower.includes(k))) return 'credit';
  // Default to credit for "add ... to <name>" style sentences
  if (/\b(add|add to|give|জমা|দাও|दो)\b/.test(lower)) return 'credit';
  return 'cash';
}

// Extracts item + amount pairs from phrases like:
//   "500 rupees for rice", "rice 500", "oil for 100 rupees"
function extractItems(lower: string): LedgerItem[] {
  const items: LedgerItem[] = [];

  // Pattern A: "<amount> rupees for <item>" / "<amount> rupees of <item>"
  const patternA = /(\d+)\s*(?:rupees?|rs\.?|₹|taka|টাকা|रुपये)?\s*(?:for|of|ke liye|কে|কে|ke)\s+([a-z\u0900-\u097F\u0980-\u09FF][a-z\u0900-\u097F\u0980-\u09FF\s]*?)(?=\s+(?:and|,|aur|এবং|और|add|to|for|\d|$))/g;
  let m: RegExpExecArray | null;
  while ((m = patternA.exec(lower)) !== null) {
    const amount = parseInt(m[1], 10);
    const name = m[2].trim().replace(/\s+(and|aur|এবং|और)$/i, '').trim();
    if (amount > 0 && name) items.push({ name: capitalize(name), amount });
  }

  // Pattern B: "<item> for <amount> rupees" / "<item> <amount>"
  const patternB = /([a-z\u0900-\u097F\u0980-\u09FF][a-z\u0900-\u097F\u0980-\u09FF\s]*?)\s*(?:for)?\s*(\d+)\s*(?:rupees?|rs\.?|₹|taka|টাকা|रुपये)?/g;
  while ((m = patternB.exec(lower)) !== null) {
    const name = m[1].trim().replace(/\s+(and|aur|এবং|और)$/i, '').trim();
    const amount = parseInt(m[2], 10);
    if (amount > 0 && name && !name.match(/^(credit|cash|rupees?|rs|to|for|add|and|aur|chacha|chacha's)$/i)) {
      const exists = items.some((it) => it.name.toLowerCase() === name.toLowerCase());
      if (!exists) items.push({ name: capitalize(name), amount });
    }
  }

  return items;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// Extracts the customer name after phrases like "to <name>'s credit" / "for <name>"
function extractCustomerName(lower: string): string {
  // "to <name>'s credit" / "to <name> credit"
  let m = lower.match(/to\s+([a-z\u0900-\u097F\u0980-\u09FF][a-z\u0900-\u097F\u0980-\u09FF\s]*?)'s\s*(?:credit|udhar|khata)/);
  if (m) return titleCase(m[1].trim());

  m = lower.match(/to\s+([a-z\u0900-\u097F\u0980-\u09FF][a-z\u0900-\u097F\u0980-\u09FF\s]*?)\s+(?:credit|udhar|khata|account)/);
  if (m) return titleCase(m[1].trim());

  // "for <name>" at end after items removed — look for "rahim chacha"
  m = lower.match(/(?:to|for)\s+([a-z\u0900-\u097F\u0980-\u09FF][a-z\u0900-\u097F\u0980-\u09FF\s]*?)(?:'s)?(?:\s+(?:credit|khata|account|udhar))?$/);
  if (m) {
    const candidate = m[1].trim();
    // Avoid treating item names as customer names
    if (!candidate.match(/^(rice|oil|sugar|tea|salt|flour|atta|milk|bread|water)$/i)) {
      return titleCase(candidate);
    }
  }

  // Look for honorific patterns: "Rahim Chacha", "Seth ji", etc.
  m = lower.match(/([a-z\u0900-\u097F\u0980-\u09FF]+(?:\s+(?:chacha|chachi|mama|bhai|didi|seth|ji|uncle|aunty|sir)))\b/i);
  if (m) return titleCase(m[1].trim());

  return '';
}

function titleCase(s: string): string {
  return s.split(/\s+/).map(capitalize).join(' ');
}

export function parseTransaction(text: string): ParsedTransaction | null {
  if (!text || !text.trim()) return null;
  const lower = normalize(text);

  const items = extractItems(lower);
  const totalAmount = items.reduce((sum, it) => sum + it.amount, 0);
  const type = detectType(lower);
  const customerName = extractCustomerName(lower);

  if (items.length === 0) return null;

  return {
    customerName: customerName || 'Unknown Customer',
    items,
    totalAmount,
    type,
  };
}

export function buildConfirmationText(
  parsed: ParsedTransaction,
  lang: string
): string {
  const total = parsed.totalAmount;
  const name = parsed.customerName;
  const typeWord = parsed.type === 'credit' ? 'credit' : 'cash sale';

  if (lang.startsWith('bn')) {
    return `${total} টাকা ${parsed.type === 'credit' ? 'বাকি' : 'নগদ'} যোগ হয়েছে ${name}-এর জন্য।`;
  }
  if (lang.startsWith('hi')) {
    return `${name} के लिए ${total} रुपये ${parsed.type === 'credit' ? 'उधार' : 'नगद'} जोड़ दिए गए।`;
  }
  return `Added ${total} rupees ${typeWord} for ${name}.`;
}
