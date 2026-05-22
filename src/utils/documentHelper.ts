import { DocumentItem, DocCategory, DelayStatus } from '../types';

/**
 * Generates formatted date (YYYY-MM-DD) with an offset of days.
 */
export function getFormattedDateOffset(offsetDays: number = 0, baseDateStr?: string): string {
  // If baseDateStr is given, parse it. Otherwise, default to today's local time.
  const base = baseDateStr ? new Date(baseDateStr) : new Date();
  const targetDate = new Date(base);
  targetDate.setDate(base.getDate() + offsetDays);
  
  const yyyy = targetDate.getFullYear();
  const mm = String(targetDate.getMonth() + 1).padStart(2, '0');
  const dd = String(targetDate.getDate()).padStart(2, '0');
  
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Calculates the age of a document (in integer days) relative to a given target reference date.
 */
export function getDaysDifference(postedDateStr: string, referenceDateStr: string): number {
  const post = new Date(postedDateStr);
  const ref = new Date(referenceDateStr);
  
  // Set times to midnight to ensure exact UTC or local date differences
  post.setHours(0, 0, 0, 0);
  ref.setHours(0, 0, 0, 0);
  
  const diffTime = ref.getTime() - post.getTime();
  // Return the ceiling or floor of division to get exact day counts
  return Math.floor(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Dynamically computes a document's Category ('New' | 'Pending') and DelayStatus
 * based on the target reference date being viewed.
 */
export function enrichDocumentForDate(doc: DocumentItem, referenceDate: string): DocumentItem {
  const isResolved = doc.resolvedOn && referenceDate >= doc.resolvedOn;

  if (doc.date === referenceDate) {
    return {
      ...doc,
      category: isResolved ? 'Resolved' : (doc.category === 'Pending' ? 'Pending' : 'New'),
      delayStatus: doc.category === 'Pending' ? (doc.delayStatus || 'normal') : 'normal'
    };
  } else if (doc.date < referenceDate) {
    const elapsedDays = getDaysDifference(doc.date, referenceDate);
    
    let delayStatus: DelayStatus = doc.delayStatus || 'normal';
    // If the elapsed days indicate a higher delay status, upgrade it dynamically
    const dayThresholds: { [key in DelayStatus]: number } = {
      'normal': 0,
      'tunda_1': 1,
      'tunda_3': 3,
      'tunda_7': 7
    };
    
    const currentWeight = dayThresholds[delayStatus];
    
    let computedDelay: DelayStatus = 'normal';
    if (elapsedDays > 7) {
      computedDelay = 'tunda_7';
    } else if (elapsedDays > 3) {
      computedDelay = 'tunda_3';
    } else if (elapsedDays > 1) {
      computedDelay = 'tunda_1';
    }
    
    const computedWeight = dayThresholds[computedDelay];
    if (computedWeight > currentWeight) {
      delayStatus = computedDelay;
    }

    if (doc.category === 'New') {
      return {
        ...doc,
        category: isResolved ? 'Resolved' : 'New',
        delayStatus: 'normal'
      };
    }

    return {
      ...doc,
      category: isResolved ? 'Resolved' : 'Pending',
      delayStatus
    };
  } else {
    // If the doc date is in the future relative to our reference, it's considered 'New'
    return {
      ...doc,
      category: 'New',
      delayStatus: 'normal'
    };
  }
}

/**
 * Dynamically enriches a batch of documents for a specific target reference date.
 */
export function enrichDocumentsList(docs: DocumentItem[], referenceDate: string): DocumentItem[] {
  return docs.map(d => enrichDocumentForDate(d, referenceDate));
}
