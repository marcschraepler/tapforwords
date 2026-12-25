/** What the CI runs of one commit say, from the GitHub API; the newest run counts. */
export function ciVerdict(runs) {
  if (!runs.length) return 'missing';
  const [last] = [...runs].sort((a, b) => b.run_number - a.run_number);
  if (last.status !== 'completed') return 'running';
  return last.conclusion === 'success' ? 'green' : 'red';
}
