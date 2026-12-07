export type StatedEffort = {
  /** Words taken from the posting. Absent when it never says the load. */
  effort?: string;
  /** Upper end of a stated weekly hour band. Absent when hours aren’t stated. */
  statedHoursMax?: number;
};

function paidInternship(text: string): boolean {
  return /paid\s+summer|paid\s+internship|\d+\s*-?\s*weeks?\s+paid/i.test(text);
}

/**
 * How small the work is, only from phrases the posting actually uses.
 * No guessed hours.
 */
export function statedEffort(title: string, text: string): StatedEffort {
  const blob = `${title}\n${text}`;

  const part = blob.match(
    /part[- ]?time:\s*(\d+)\s*[-–]\s*(\d+)\s*hours per week(?:,\s*(\d+)\s*days per week)?/i,
  );
  if (part) {
    const days = part[3] ? `, ${part[3]} days` : "";
    const full = /full[- ]?time:\s*\d+\s*[-–]\s*\d+\s*hours/i.test(blob);
    const band = `${part[1]}–${part[2]} hrs${days}`;
    return {
      effort: full ? `${band}, or full-time` : `${band} a week`,
      statedHoursMax: Number(part[2]),
    };
  }

  const weekHours = blob.match(
    /(\d+)\s*[-–]\s*(\d+)\s*hours?\s*(?:per|a)\s*week/i,
  );
  if (weekHours) {
    return {
      effort: `${weekHours[1]}–${weekHours[2]} hrs a week`,
      statedHoursMax: Number(weekHours[2]),
    };
  }

  const titleHours = title.match(/(\d+)\s*uur\b/i);
  if (titleHours) {
    return {
      effort: `${titleHours[1]} hrs`,
      statedHoursMax: Number(titleHours[1]),
    };
  }

  const basis = blob.match(/op basis van\s*(\d+)\s*uur/i);
  if (basis) {
    return {
      effort: `${basis[1]} hrs`,
      statedHoursMax: Number(basis[1]),
    };
  }

  const weeks = blob.match(/(\d+)\s*[- ]?weeks?\b/i);
  if (weeks && /intern/i.test(title)) {
    const n = weeks[1];
    const paid = paidInternship(blob);
    return {
      effort: paid ? `${n}-week paid internship` : `${n}-week internship`,
    };
  }

  if (/bijbaan/i.test(blob)) return { effort: "side job" };

  if (/intern/i.test(title) && /summer/i.test(title)) {
    return { effort: "summer internship" };
  }

  if (/\bintern(?:ship)?\b/i.test(title)) return { effort: "internship" };

  return {};
}
