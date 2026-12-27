/**
 * Returns text between a first-strong isolate (U+2068) and a pop directional isolate (U+2069), so
 * it keeps its own direction and order inside a message that's shown as plain text, such as a
 * native `<option>` or a select's label. Use it for a value whose direction can differ from the
 * message's, such as a stop's name before its ID, which a right-to-left language would otherwise
 * show after the ID. In markup, use `<bdi>` instead.
 */
export const isolate = (text: string) => `\u2068${text}\u2069`;
