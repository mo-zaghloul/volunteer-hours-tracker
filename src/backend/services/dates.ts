/** The team stores instants and shows days in Cairo time (see decisions.md). */
export const toCairoDay = (date: Date): string =>
  date.toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }); // en-CA gives YYYY-MM-DD

export const toCairoTime = (date: Date): string =>
  date.toLocaleTimeString('en-GB', {
    timeZone: 'Africa/Cairo',
    hour: '2-digit',
    minute: '2-digit',
  });
