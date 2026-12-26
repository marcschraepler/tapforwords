/**
 * Prototype for Marc's decision: “Yes”, “No” and “Don't know” below the card shown large. Off unless a build sets
 * PUBLIC_CARD_ANSWERS=1 (preview only). Concept and open questions: docs/aphasia-card-product-strategy.md.
 */
export const CARD_ANSWERS: boolean = import.meta.env.PUBLIC_CARD_ANSWERS === '1';
