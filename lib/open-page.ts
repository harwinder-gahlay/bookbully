/**
 * Leaves the page with a full load. Used when the session changes, so that no
 * page cached for the previous person can be shown.
 */
export function openPage(path: string) {
  window.location.assign(path);
}
