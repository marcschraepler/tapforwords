const DAY = 86_400_000;

/**
 * @param {{
 *   pages: { url: string, status: number, body: Buffer, error?: string }[],
 *   files: { url: string, status: number, type: string, error?: string }[],
 *   expires?: string,
 *   advisories?: { high?: number, critical?: number },
 *   now: number,
 * }} seen
 * @returns {string[]}
 */
export function maintenanceProblems({ pages, files, expires, advisories, now }) {
  const problems = [];
  for (const p of pages) {
    if (p.status !== 200) problems.push(`${p.url} answers with ${p.error ?? p.status}`);
    else if (!p.body.toString().includes('data-app-tiles')) problems.push(`${p.url} shows no board`);
  }
  for (const f of files) {
    if (f.status !== 200) problems.push(`${f.url} answers with ${f.error ?? f.status}`);
    // A missing file can also come back as a web page with status 200.
    else if (f.type.startsWith('text/html')) problems.push(`${f.url} is a web page instead of the file`);
  }
  if (!expires) problems.push('the expiry date of the domain could not be read');
  else {
    const days = Math.floor((Date.parse(expires) - now) / DAY);
    if (days < 45) problems.push(`the domain expires in ${days} days (${expires.slice(0, 10)})`);
  }
  if (!advisories) problems.push('npm audit gave no result');
  else if (advisories.high || advisories.critical) problems.push(`npm audit: ${advisories.critical ?? 0} critical and ${advisories.high ?? 0} high advisories in shipped packages`);
  return problems;
}
