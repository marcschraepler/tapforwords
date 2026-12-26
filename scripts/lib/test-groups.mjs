/** The tests of one CI machine, out of the output of `playwright test --list`. */

/** @param {string} output @returns {string[]} one line per test */
export function listedTests(output) {
  const tests = output.split('\n').map((line) => line.trim()).filter((line) => /^\[[^\]]+\] › /.test(line));
  const total = Number(output.match(/^Total: (\d+) tests?/m)?.[1]);
  if (!total || total !== tests.length) throw new Error(`Playwright announced ${total} tests, ${tests.length} were read.`);
  return tests;
}

/**
 * Dealt out in turn: the slow tests stand next to each other in their files (one per language), and Playwright's own
 * `--shard` cuts the list into connected pieces, so one machine got most of them and took four times as long.
 * @param {string[]} tests @param {number} part from 1 @param {number} parts
 */
export const groupOf = (tests, part, parts) => tests.filter((_, i) => i % parts === part - 1);
