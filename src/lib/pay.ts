/** Extract compensation only when the posting literally states it. */

function decodeEntities(input: string): string {
  let text = input;
  // Greenhouse bodies are often entity-encoded once or twice.
  for (let i = 0; i < 2; i++) {
    text = text
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/gi, " ")
      .replace(/&#160;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
        String.fromCharCode(parseInt(hex, 16)),
      )
      .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)));
  }
  return text;
}

function tidyMoney(raw: string): string {
  const n = Number(raw.replace(/,/g, ""));
  if (!Number.isFinite(n)) return raw.replace(/,/g, "");
  if (Math.abs(n - Math.round(n)) < 0.001) return Math.round(n).toLocaleString("en-US");
  return n.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

function withUnit(a: string, b: string | undefined, unit: string): string | undefined {
  if (!unit) return undefined;
  const left = tidyMoney(a);
  const right = b ? tidyMoney(b) : left;
  if (!left || !right) return undefined;
  if (left === right) return `$${left}${unit}`;
  return `$${left}–$${right}${unit}`;
}

function unitIn(text: string): string {
  if (/per hour|\bhourly\b|an hour|\/\s*hr\b/i.test(text)) return " / hr";
  if (/per week|\ba week\b|\/\s*wk\b|\bweekly\b/i.test(text)) return " / wk";
  if (/per month|\ba month\b|\/\s*mo\b|\bmonthly\b/i.test(text)) return " / mo";
  if (/per year|\ba year\b|\/\s*yr\b|\bannually\b|\bannual\b/i.test(text)) return " / yr";
  return "";
}

/** Drop scripts and data attributes so a hidden sheet cannot invent a wage. */
function visibleSource(raw: string): string {
  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/\s(?:data-|on)[\w:-]*=(?:"[^"]*"|'[^']*')/gi, " ");
}

function placeHits(zoneCities: string, place: string): boolean {
  const loc = place.toLowerCase();
  return zoneCities
    .split(/\s*(?:;|•|·|\|)\s*/)
    .map((part) => part.split(",")[0]?.trim().toLowerCase() ?? "")
    .some((city) => city.length > 2 && loc.includes(city));
}

/**
 * A wage a compensation line actually states, with its unit.
 * "Up to" and commission are not that wage.
 */
export function statedWage(text: string | undefined): string | undefined {
  if (!text) return undefined;
  const plain = decodeEntities(text).replace(/\s+/g, " ");
  const euroRange = plain.match(
    /€\s*([\d.]+,\d{2})\s*en\s*€\s*([\d.]+,\d{2})[\s\S]{0,48}per uur/i,
  );
  if (euroRange) return `€${euroRange[1]}–€${euroRange[2]} / hr`;
  const euroHour = plain.match(/€\s*([\d.]+,\d{2})\s*per uur/i);
  if (euroHour) return `€${euroHour[1]} / hr`;
  const euroMonth = plain.match(/€\s*([\d.]+),-?\s*per maand/i);
  if (euroMonth) return `€${euroMonth[1]} / mo`;

  const patterns: { re: RegExp; unit: string }[] = [
    {
      re: /\$\s*([\d,.]+)\s*(?:[-–]\s*\$?\s*([\d,.]+))?\s*(?:per hour|an hour|\/\s*hours?)\b/i,
      unit: " / hr",
    },
    {
      re: /\$\s*([\d,.]+)\s*(?:[-–]\s*\$?\s*([\d,.]+))?\s*(?:per week|a week|\/\s*wk)\b/i,
      unit: " / wk",
    },
    {
      re: /\$\s*([\d,.]+)\s*(?:[-–]\s*\$?\s*([\d,.]+))?\s*(?:per month|a month|\/\s*mo)\b/i,
      unit: " / mo",
    },
    {
      re: /\$\s*([\d,.]+)\+?\s*(?:per year|a year|annually|\/\s*yr)\b/i,
      unit: " / yr",
    },
  ];
  const found: { index: number; text: string }[] = [];
  for (const pattern of patterns) {
    const flags = pattern.re.flags.includes("g") ? pattern.re.flags : `${pattern.re.flags}g`;
    const re = new RegExp(pattern.re.source, flags);
    for (const match of plain.matchAll(re)) {
      if (match.index == null) continue;
      const window = plain.slice(Math.max(0, match.index - 64), match.index + match[0].length + 48);
      if (/\b(commission|uncapped)\b/i.test(window)) continue;
      const figure = withUnit(match[1], match[2], pattern.unit);
      if (!figure) continue;
      const lead = /\bup to\b/i.test(window)
        ? "up to "
        : /\baverage\b/i.test(window)
          ? "average "
          : "";
      found.push({ index: match.index, text: `${lead}${figure}` });
    }
  }
  if (!found.length) return undefined;
  found.sort((a, b) => a.index - b.index);
  return found[0].text;
}

/**
 * The figure the posting states for this place, with the unit.
 * Nothing, when the posting does not state one figure for this place.
 */
export function extractStatedPay(
  htmlOrText: string | null | undefined,
  place?: string,
): string | undefined {
  if (!htmlOrText) return undefined;
  const raw = visibleSource(decodeEntities(htmlOrText));

  const zones = [
    ...raw.matchAll(
      /class="title"[^>]*>\s*Zone\s*\d+\s*\(([^)]+)\)\s*<\/div>\s*<div class="pay-range">\s*<span>\$?\s*([\d,.]+)<\/span>[\s\S]{0,240}?<span>\$?\s*([\d,.]+)/gi,
    ),
  ];
  if (zones.length) {
    const block = raw.match(/class="content-pay-transparency"[\s\S]{0,5000}/i)?.[0] ?? raw;
    const unit = unitIn(stripHtml(block));
    const chosen = place
      ? zones.filter((zone) => placeHits(zone[1], place))
      : zones.length === 1
        ? zones
        : [];
    if (chosen.length !== 1) return undefined;
    return withUnit(chosen[0][2], chosen[0][3], unit);
  }

  const ranges = [
    ...raw.matchAll(
      /class="pay-range"[^>]*>\s*<span>\$?\s*([\d,.]+)<\/span>[\s\S]{0,240}?<span>\$?\s*([\d,.]+)/gi,
    ),
  ];
  if (ranges.length === 1) {
    const block = raw.match(/class="content-pay-transparency"[\s\S]{0,5000}/i)?.[0] ?? "";
    const around = stripHtml(
      block ||
        raw.slice(Math.max(0, (ranges[0].index ?? 0) - 900), (ranges[0].index ?? 0) + 160),
    );
    return withUnit(ranges[0][1], ranges[0][2], unitIn(around));
  }
  if (ranges.length > 1) return undefined;

  const plain = stripHtml(raw);
  const city = place?.split(",")[0]?.trim();
  if (city && /\bzone\s*\d+/i.test(plain)) {
    const parts = plain.split(/(?=Zone\s*\d+)/i);
    const hit = parts.find((part) => part.toLowerCase().includes(city.toLowerCase()));
    return hit ? statedWage(hit) : undefined;
  }

  return statedWage(plain);
}

export function stripHtml(htmlOrText: string | null | undefined): string {
  if (!htmlOrText) return "";
  const raw = decodeEntities(htmlOrText);
  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractListItems(htmlOrText: string | null | undefined, limit = 4): string[] {
  if (!htmlOrText) return [];
  const raw = decodeEntities(htmlOrText);
  const items = [...raw.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)]
    .map((m) =>
      m[1]
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter((t) => t.length > 12 && t.length < 220);
  return items.slice(0, limit);
}
