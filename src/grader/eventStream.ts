/** A line longer than this isn't an event of ours: the rest of it is dropped, so nothing piles up in memory. */
const MAX_LINE = 8_192;

/**
 * Reads a server-sent event stream piece by piece and reports each event's name (`message` when it has none).
 * Comments, data, ids and retry hints are skipped: an event here only means "look again".
 */
export function eventNames(onEvent: (name: string) => void): (chunk: string) => void {
  let line = '';
  let afterCr = false;
  let name = '';
  let any = false;
  const end = () => {
    if (!line) {
      if (any) onEvent(name || 'message');
      name = '';
      any = false;
    } else if (!line.startsWith(':')) {
      const colon = line.indexOf(':');
      const field = colon < 0 ? line : line.slice(0, colon);
      if (field === 'event') name = colon < 0 ? '' : line.slice(colon + 1).replace(/^ /, '');
      if (field === 'event' || field === 'data') any = true;
    }
    line = '';
  };
  return (chunk) => {
    for (const c of chunk) {
      if (c === '\n' && afterCr) {
        afterCr = false; // the second half of \r\n
        continue;
      }
      afterCr = c === '\r';
      if (c === '\n' || c === '\r') end();
      else if (line.length < MAX_LINE) line += c;
    }
  };
}
