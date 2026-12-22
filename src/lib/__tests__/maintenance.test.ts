import { describe, expect, it } from 'vitest';
import { maintenanceProblems } from '../../../scripts/lib/maintenance.mjs';

const now = Date.parse('2027-06-01T00:00:00Z');
const page = { url: 'https://x/', status: 200, body: Buffer.from('<ul data-app-tiles>') };
const file = { url: 'https://x/a.m4a', status: 200, type: 'audio/mp4' };
const fine = { pages: [page], files: [file], expires: '2027-12-09T00:00:00Z', advisories: { high: 0, critical: 0 }, now };

describe('Monthly look at the published app', () => {
  it('says nothing while everything works', () => {
    expect(maintenanceProblems(fine)).toEqual([]);
  });
  it.each([
    ['page down', { pages: [{ ...page, status: 0, error: 'ENOTFOUND' }] }, 'ENOTFOUND'],
    ['page without the board', { pages: [{ ...page, body: Buffer.from('<h1>Hello</h1>') }] }, 'shows no board'],
    ['recording missing', { files: [{ ...file, status: 404 }] }, '404'],
    ['web page in place of a file', { files: [{ ...file, type: 'text/html; charset=utf-8' }] }, 'instead of the file'],
    ['domain about to expire', { expires: '2027-06-20T00:00:00Z' }, 'expires in 19 days'],
    ['domain date unknown', { expires: undefined }, 'could not be read'],
    ['serious advisory', { advisories: { high: 1, critical: 0 } }, '1 high'],
    ['audit without result', { advisories: undefined }, 'no result'],
  ])('reports: %s', (_, change, text) => {
    const problems = maintenanceProblems({ ...fine, ...change });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(text);
  });
});
