/**
 * Runs code taken from the page URL. Deliberately unsafe: proof that CodeQL blocks injection.
 * @returns Whatever the code returns.
 */
export function runFromUrl(): unknown {
  const code = window.location.hash.slice(1);
  return eval(code);
}
