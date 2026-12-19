/** Plain text for SRT query field plainText: strip HTML-like tags and {...} override text, keep line breaks */
export function toSrtPlainText(text: string): string {
  return text.replace(/<[^>]*>/g, '').replace(/\{[^}]*\}/g, '')
}
