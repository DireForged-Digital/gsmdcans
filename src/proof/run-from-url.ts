/** Runs code taken from the page URL. Deliberately unsafe: proof that CodeQL blocks injection. */
export function runFromUrl(): void {
  const code = window.location.hash.slice(1);
  const script = document.createElement('script');
  script.text = code;
  document.body.append(script);
}
