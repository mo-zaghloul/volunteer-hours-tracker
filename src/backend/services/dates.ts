/** The team stores instants and shows days in Cairo time (see decisions.md). */
export const toCairoDay = (date: Date): string =>
  date.toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }); // en-CA gives YYYY-MM-DD
