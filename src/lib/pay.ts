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

export function extractStatedPay(htmlOrText: string | null | undefined): string | undefined {
  if (!htmlOrText) return undefined;
  const raw = decodeEntities(htmlOrText);

  const zones = [
    ...raw.matchAll(
      /US Zone \d:\s*\$([\d.]+)\s*[-–]\s*\$([\d.]+)\s*per hour/gi,
    ),
  ];
  if (zones.length) {
    const nums = zones
      .flatMap((zone) => [Number(zone[1]), Number(zone[2])])
      .filter((n) => Number.isFinite(n));
    const min = Math.min(...nums);
    const max = Math.max(...nums);
    const money = (n: number) =>
      Number.isInteger(n) ? String(n) : n.toFixed(2);
    return `$${money(min)}–$${money(max)} / hr`;
  }

  const dollarHour = raw.match(
    /\$\s*([\d,.]+)\s*[-–]\s*\$?\s*([\d,.]+)\s*\/?\s*(?:hr|hour)/i,
  );
  if (dollarHour) {
    const tidy = (value: string) => value.replace(/\.00$/, "");
    const around = raw.slice(
      dollarHour.index ?? 0,
      (dollarHour.index ?? 0) + dollarHour[0].length + 24,
    );
    const tips = /plus tips/i.test(around) ? " plus tips" : "";
    return `$${tidy(dollarHour[1])}–$${tidy(dollarHour[2])} / hr${tips}`;
  }

  const euroRange = raw.match(
    /€\s*([\d.]+,\d{2})\s*en\s*€\s*([\d.]+,\d{2})[\s\S]{0,48}per uur/i,
  );
  if (euroRange) return `€${euroRange[1]}–€${euroRange[2]} / hr`;

  const euroHour = raw.match(/€\s*([\d.]+,\d{2})\s*per uur/i);
  if (euroHour) return `€${euroHour[1]} / hr`;

  const euroMonth = raw.match(/€\s*([\d.]+),-?\s*per maand/i);
  if (euroMonth) return `€${euroMonth[1]} / mo`;

  const widget = raw.match(
    /class="pay-range"[^>]*>\s*<span>\$?\s*([\d,.]+)<\/span>\s*<span[^>]*>[^<]*<\/span>\s*<span>\$?\s*([\d,.]+)\s*(?:USD)?<\/span>/i,
  );
  if (widget) {
    const a = widget[1];
    const b = widget[2];
    const around = raw.slice(Math.max(0, (widget.index ?? 0) - 220), (widget.index ?? 0) + 80);
    const hourly = /hourly|per hour|\/\s*hr/i.test(around);
    const unit = hourly ? " / hr" : "";
    if (a === b) return `$${a}${hourly ? " / hr" : " USD"}`;
    return `$${a}–$${b}${unit}`;
  }

  const zone = raw.match(
    /US Zone 1:\s*(\$[\d.]+)\s*[-–]\s*(\$[\d.]+)\s*per hour/i,
  );
  if (zone) {
    return `${zone[1]}–${zone[2]} / hr`;
  }

  const range = raw.match(
    /(?:salary|compensation|pay)\s*(?:range)?[^$]{0,40}(\$[\d,]+(?:\.\d+)?)\s*[-–]\s*(\$?[\d,]+(?:\.\d+)?)\s*(\/?\s*(?:hr|hour|mo|month|yr|year|annually))?/i,
  );
  if (range) {
    const unit = (range[3] || "").replace(/\s+/g, "").toLowerCase();
    const suffix =
      unit.includes("hr") || unit.includes("hour")
        ? " / hr"
        : unit.includes("mo")
          ? " / mo"
          : unit.includes("yr") || unit.includes("year") || unit.includes("annual")
            ? " / yr"
            : "";
    const right = range[2].startsWith("$") ? range[2] : `$${range[2]}`;
    return `${range[1]}–${right}${suffix}`;
  }

  return undefined;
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
