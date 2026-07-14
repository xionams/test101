import { describe, expect, it } from 'vitest';
import { buildRows } from './buildRows';
import type { TextMessage } from '../parser/types';

function textMsg(id: string, sender: string, iso: string): TextMessage {
  return {
    id,
    sender,
    timestamp: new Date(iso),
    rawDate: iso,
    raw: '',
    type: 'text',
    text: 'hi',
    links: [],
  };
}

describe('buildRows', () => {
  it('inserts one date separator per calendar day', () => {
    const rows = buildRows([
      textMsg('1', 'A', '2024-01-01T10:00:00'),
      textMsg('2', 'B', '2024-01-01T11:00:00'),
      textMsg('3', 'A', '2024-01-02T09:00:00'),
    ]);
    const dateRows = rows.filter((r) => r.kind === 'date');
    expect(dateRows).toHaveLength(2);
    expect(rows.map((r) => r.kind)).toEqual(['date', 'message', 'message', 'date', 'message']);
  });

  it('marks consecutive same-sender messages as grouped', () => {
    const rows = buildRows([
      textMsg('1', 'A', '2024-01-01T10:00:00'),
      textMsg('2', 'A', '2024-01-01T10:01:00'),
      textMsg('3', 'B', '2024-01-01T10:02:00'),
    ]);
    const messageRows = rows.filter((r) => r.kind === 'message');
    expect(messageRows.map((r) => r.groupedWithPrevious)).toEqual([false, true, false]);
  });

  it('resets grouping across a date separator', () => {
    const rows = buildRows([
      textMsg('1', 'A', '2024-01-01T23:59:00'),
      textMsg('2', 'A', '2024-01-02T00:01:00'),
    ]);
    const messageRows = rows.filter((r) => r.kind === 'message');
    expect(messageRows.map((r) => r.groupedWithPrevious)).toEqual([false, false]);
  });
});
