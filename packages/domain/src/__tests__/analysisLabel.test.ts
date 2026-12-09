import { describe, expect, it } from 'vitest';
import { analysisGeneratedLabel } from '../analysis';

describe('quando a análise foi gerada', () => {
  const today = new Date(2026, 10, 20, 12);
  it('hoje, ontem ou o dia', () => {
    expect(analysisGeneratedLabel(new Date(2026, 10, 20, 8, 3).toISOString(), today)).toBe('hoje às 8:03');
    expect(analysisGeneratedLabel(new Date(2026, 10, 19, 21, 30).toISOString(), today)).toBe('ontem às 21:30');
    expect(analysisGeneratedLabel(new Date(2026, 10, 12, 8).toISOString(), today)).toBe('em 12/11');
  });
});
