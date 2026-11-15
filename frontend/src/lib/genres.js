// A short genre list is easier to scan: show the first few (and always the selected one) until "more" is pressed.
export const GENRE_LIMIT = 8;

export function visibleGenres(all, selected, expanded, limit = GENRE_LIMIT) {
  if (expanded || all.length <= limit + 1) return all;
  const head = all.slice(0, limit);
  return selected && !head.includes(selected) && all.includes(selected) ? [...head, selected] : head;
}
