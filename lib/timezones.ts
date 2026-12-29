/** Every time zone the runtime knows, plus the current one if it goes by an older name. */
export function timezoneOptions(current: string): string[] {
  return [...new Set([...Intl.supportedValuesOf("timeZone"), "UTC", current])].sort();
}
