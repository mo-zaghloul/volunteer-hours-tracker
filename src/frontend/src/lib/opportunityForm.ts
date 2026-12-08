export interface OpportunityForm {
  title: string;
  description: string;
  /** Value of <input type="datetime-local">, local time of the browser. */
  date: string;
  places: string;
}

export const emptyOpportunityForm: OpportunityForm = {
  title: '',
  description: '',
  date: '',
  places: '1',
};

/**
 * Turns the form into the POST /api/opportunities body. Validation stays on the server
 * (one set of rules), so a bad value is sent as is and the server's field error is shown.
 */
export function toOpportunityInput(form: OpportunityForm) {
  const date = form.date ? new Date(form.date) : null;
  return {
    title: form.title,
    description: form.description,
    date: date && !Number.isNaN(date.getTime()) ? date.toISOString() : form.date,
    places: form.places.trim() === '' ? NaN : Number(form.places),
  };
}
