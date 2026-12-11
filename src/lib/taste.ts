/**
 * Personal ranking for subscribers.
 *
 * Three signals, all computed on the device:
 *  1. What they picked ("things you're into") and the languages they speak.
 *  2. What they wrote: hobbies and past experience, matched by keyword.
 *  3. What they swiped: saves pull a kind of place up, skips push it down.
 *
 * Nothing here calls a server or a model. The only thing that leaves the device
 * is a short list of interest ids, sent with the job search so the map can pick
 * places of those kinds (see `preferParam`).
 */
import type { Job } from "@/lib/job";

export type Facet =
  | "coffee"
  | "cooking"
  | "baking"
  | "serving"
  | "fashion"
  | "books"
  | "sports"
  | "kids"
  | "animals"
  | "music"
  | "tech"
  | "art"
  | "plants"
  | "beauty"
  | "travel"
  | "groceries"
  | "bikes"
  | "film";

type FacetDef = {
  id: Facet;
  /** Chip label, as it reads in "I'm into …". */
  label: string;
  /** How a reason line names it: "You're into {noun}". */
  noun: string;
  /** Words on a posting or a place name, across the languages we serve. */
  job: RegExp;
  /** Words people use for it in hobbies or past jobs (English and Spanish first). */
  person: RegExp;
};

// \p{L} edges so "bar" does not hit "barber" and accents count as letters.
const W = (body: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${body})(?![\\p{L}\\p{N}])`, "iu");

export const FACETS: FacetDef[] = [
  {
    id: "coffee",
    label: "coffee",
    noun: "coffee",
    job: W("caf[eé]s?|coffee|barista\\w*|espresso|cafeter[ií]a|kaffee|koffie|caff[eè]|kawiarnia"),
    person: W("coffee|caf[eé]|barista\\w*|latte\\w*|espresso"),
  },
  {
    id: "cooking",
    label: "cooking",
    noun: "cooking",
    job: W("cook\\w*|kitchen|chef|prep|line cook|cocina\\w*|cociner[oa]s?|restaurant\\w*|restaurante|pizz\\w*|burger\\w*|deli|sandwich\\w*|fast food|k[uü]che|keuken|cuisine|cucina|friegaplatos|dishwash\\w*"),
    person: W("cook\\w*|kitchen|chef|cocin\\w*|food|comida|recipe\\w*|receta\\w*|grill\\w*|bbq"),
  },
  {
    id: "baking",
    label: "baking",
    noun: "baking",
    job: W("bak\\w*|pastr\\w*|patisser\\w*|p[aâ]tisserie|panader[ií]a|panader[oa]s?|pasteler[ií]a|boulangerie|b[aä]ckerei|bakkerij|panetteria|donut\\w*|cake\\w*|ice cream|helader[ií]a|gelat\\w*"),
    person: W("bak\\w*|cake\\w*|pastr\\w*|hornear|reposter[ií]a|pasteles?|cookies?|bread|pan casero|cupcakes?|dessert\\w*|postres?"),
  },
  {
    id: "serving",
    label: "serving people",
    noun: "serving people",
    job: W("waiter\\w*|waitress\\w*|server\\w*|host\\w*|busser\\w*|food runner\\w*|camarer[oa]s?|meser[oa]s?|bar|pub|biergarten|beer garden|bistro|brasserie|kellner\\w*|serveu\\w*|cameriere|bediening|horeca\\w*|floor help|counter help"),
    person: W("waiter\\w*|waitress\\w*|waiting tables|serv(?:ed|ing) (?:tables|customers)|camarer\\w*|hosting|host(?:ed)? (?:events|parties)|customer service|atenci[oó]n al cliente|hospitality|hosteler[ií]a"),
  },
  {
    id: "fashion",
    label: "fashion",
    noun: "fashion",
    job: W("cloth\\w*|fashion|apparel|boutique|shoes?|shoe shop|sneakers?|ropa|moda|zapater[ií]a|zapatos|v[eê]tements|kleding|bekleidung|abbigliamento|zara|h&m|primark|mango|pull&bear|bershka|stradivarius|uniqlo"),
    person: W("fashion|clothes|clothing|style|styling|outfits?|sneakers?|moda|ropa|vintage|thrift\\w*|sewing|coser|costura"),
  },
  {
    id: "books",
    label: "books",
    noun: "books",
    job: W("books?|bookshop|bookstore|librer[ií]a|librairie|buchhandlung|boekhandel|libreria|stationery|papeler[ií]a|comics?"),
    person: W("books?|reading|read(?:ing)? novels|novels?|leer|lectura|libros?|comics?|manga|writing|escribir|poetry|poes[ií]a|library|biblioteca"),
  },
  {
    id: "sports",
    label: "sports",
    noun: "sports",
    job: W("sports?|sport shop|gym|fitness|decathlon|deportes?|deportiv\\w*|gimnasio|polideportivo|swim\\w*|piscina|tennis|padel|p[aá]del|golf|climbing|escalada|bowling|ice rink|skate\\w*"),
    person: W("sports?|soccer|football|f[uú]tbol|basketball|baloncesto|tennis|padel|p[aá]del|gym|fitness|running|correr|swim\\w*|nadar|nataci[oó]n|climb\\w*|escalada|volleyball|voleibol|rugby|hockey|skat\\w*|surf\\w*|ski\\w*|coach\\w*|entrenador\\w*|dance|dancing|bailar|baile|martial arts|karate|judo|boxing|boxeo|cycling"),
  },
  {
    id: "kids",
    label: "kids",
    noun: "working with kids",
    job: W("toys?|toy shop|juguete\\w*|jugueter[ií]a|kids?|child\\w*|ni[ñn]os|infantil|camp|campamento|daycare|guarder[ií]a|tutor\\w*|nanny|babysit\\w*|monitor\\w*|spielwaren|speelgoed|jouets"),
    person: W("babysit\\w*|nanny|ni[ñn]era|canguro|kids|children|child ?care|cuidar ni[ñn]os|tutor\\w*|clases particulares|camp counsel\\w*|monitor\\w*|summer camp|campamento|siblings?|cousins?|teaching|ense[ñn]ar|scouts?"),
  },
  {
    id: "animals",
    label: "animals",
    noun: "animals",
    job: W("pets?|pet shop|pet store|petco|tiendanimal|kiwoko|animal\\w*|mascotas?|dogs?|perros?|cats?|gatos?|vet\\w*|veterinari\\w*|groom\\w*|horses?|caballos?|tierhandlung|dierenwinkel|animalerie|stables?"),
    person: W("pets?|animals?|animales|dogs?|perros?|cats?|gatos?|horses?|caballos?|equitaci[oó]n|riding|dog ?walk\\w*|pasear perros|pet ?sit\\w*|mascotas?|vet\\w*|volunteer(?:ed|ing)? at (?:a |the )?shelter|protectora"),
  },
  {
    id: "music",
    label: "music",
    noun: "music",
    job: W("music\\w*|m[uú]sica|instruments?|guitar\\w*|piano\\w*|records?|vinyl|discos|tienda de m[uú]sica|concert\\w*|festival\\w*|venue|sala de conciertos|musikhaus|muziekwinkel"),
    person: W("music\\w*|m[uú]sica|guitar\\w*|guitarra|piano|drums?|bater[ií]a|violin\\w*|viol[ií]n|sing\\w*|cantar|choir|coro|band|banda|dj\\w*|producing beats|vinyl|records|concerts?|conciertos?|festival\\w*"),
  },
  {
    id: "tech",
    label: "tech & gaming",
    noun: "tech and games",
    job: W("electronics?|electr[oó]nica|phones?|m[oó]viles?|computers?|ordenadores?|inform[aá]tica|laptops?|apple|media ?markt|fnac|game ?stop|gaming|games?|videojuegos?|consolas?|it support|tech\\w*"),
    person: W("gaming|games?|video ?games?|videojuegos?|computers?|ordenadores?|pc build\\w*|coding|code|program\\w*|programar|tech\\w*|tecnolog[ií]a|phones?|electronics?|minecraft|fortnite|roblox|esports?|3d print\\w*|robot\\w*"),
  },
  {
    id: "art",
    label: "art & making",
    noun: "art and making things",
    job: W("art|arts|artist\\w*|art supplies|craft\\w*|manualidades|bellas artes|paint\\w*|pintura|frames?|marcos|stationery|papeler[ií]a|gallery|galer[ií]a|museum|museo|photo\\w*|fotograf\\w*|print shop|copister[ií]a|tattoo"),
    person: W("art|arts|drawing|dibujar|dibujo|paint\\w*|pintar|pintura|craft\\w*|manualidades|knit\\w*|tejer|crochet|ganchillo|design\\w*|dise[ñn]\\w*|photo\\w*|fotograf\\w*|film\\w* videos?|editing videos?|sketch\\w*|pottery|cer[aá]mica|calligraphy|caligraf[ií]a|diy"),
  },
  {
    id: "plants",
    label: "plants & outdoors",
    noun: "plants and the outdoors",
    job: W("florist\\w*|flor(?:es|ister[ií]a)|flowers?|garden\\w*|jard[ií]n\\w*|vivero|nursery|plants?|plantas|greengrocer|fruter[ií]a|fruit|outdoor\\w*|camping|hiking|landscap\\w*|bloemist|blumen|fleuriste"),
    person: W("garden\\w*|jardin\\w*|plants?|plantas|flowers?|flores|hiking|senderismo|camping|outdoors?|nature|naturaleza|monta[ñn]a|mountains?|fishing|pescar|farm\\w*|granja|scouts?|trekking"),
  },
  {
    id: "beauty",
    label: "beauty & hair",
    noun: "beauty and hair",
    job: W("hair\\w*|peluquer[ií]a|barber\\w*|barber[ií]a|salon|sal[oó]n|beauty|belleza|cosmetics?|cosm[eé]tica|perfum\\w*|nails?|u[ñn]as|makeup|maquillaje|sephora|douglas|druni|primor|kiko|lush|chemist|drogher[ií]a|friseur|kapper|coiffeur"),
    person: W("makeup|maquillaje|hair|pelo|peinados?|nails?|u[ñn]as|skincare|beauty|belleza|cosmetics?|cosm[eé]tica|barber\\w*|styling hair"),
  },
  {
    id: "travel",
    label: "travel & languages",
    noun: "travel and meeting people",
    job: W("hotels?|hostels?|hostal|albergue|tourism|turismo|tourist\\w*|reception\\w*|recepci[oó]n|recepcionista|guest\\w*|hu[eé]sped\\w*|travel\\w*|viajes?|tour guide|gu[ií]a tur[ií]stic\\w*|museum|museo|airport|aeropuerto"),
    person: W("travel\\w*|viajar|viajes?|languages?|idiomas?|exchange|intercambio|erasmus|tourism|turismo|tour guide|meeting people|conocer gente|volunteer\\w* abroad|reception\\w*|recepci[oó]n|hostel"),
  },
  {
    id: "groceries",
    label: "shop floor",
    noun: "shop floor work",
    job: W("supermarket\\w*|supermercado\\w*|grocer\\w*|cashier\\w*|cajer[oa]s?|stock\\w*|reponedor\\w*|bagger\\w*|corner shop|convenience|mercadona|carrefour|lidl|aldi|eroski|alcampo|consum|caprabo|tesco|sainsbury\\w*|walmart|kassa\\w*|kassierer\\w*|vakkenvuller|caissi\\w*|dependient[ae]s?|retail|sales associate\\w*|clerk\\w*|department store|el corte ingl[eé]s"),
    person: W("cashier\\w*|cajer[oa]|caja|stock\\w*|reponer|reponedor\\w*|shop|tienda|store|retail|supermarket|supermercado|family shop|negocio familiar|sold|vend[ií]|ventas|sales|market stall|mercadillo|lemonade stand"),
  },
  {
    id: "bikes",
    label: "bikes & delivery",
    noun: "bikes",
    job: W("bik\\w*|bicycl\\w*|bicis?|bicicleta\\w*|cycl\\w*|ciclis\\w*|courier\\w*|mensajer\\w*|repartidor\\w*|delivery|reparto|fiets\\w*|fahrrad\\w*|v[eé]lo|scooters?|patinetes?"),
    person: W("bik\\w*|bicycl\\w*|bicis?|bicicleta\\w*|cycl\\w*|ciclis\\w*|mtb|bmx|delivery|reparto|repart\\w*|courier|scooters?|patinetes?|fix(?:ing)? (?:bikes|things)|mechanics?"),
  },
  {
    id: "film",
    label: "movies & fun",
    noun: "movies and entertainment",
    job: W("cinema\\w*|cine|cines|movie\\w*|film\\w*|theat(?:er|re)\\w*|teatro|bowling|bolera|arcade\\w*|recreativos|escape room|amusement|parque de atracciones|theme park|kino|bioscoop"),
    person: W("movies?|films?|pel[ií]culas?|cine(?:ma)?|theat(?:er|re)|teatro|acting|actuar|drama|escape rooms?|bowling|series|anime|board games?|juegos de mesa"),
  },
];

const BY_ID = new Map(FACETS.map((facet) => [facet.id, facet]));
export const FACET_IDS = new Set<Facet>(FACETS.map((facet) => facet.id));

export function isFacet(value: unknown): value is Facet {
  return typeof value === "string" && FACET_IDS.has(value as Facet);
}

export function facetLabel(id: Facet): string {
  return BY_ID.get(id)?.label ?? id;
}

// ---------------------------------------------------------------- languages

export type Lang = "en" | "es" | "ca" | "fr" | "de" | "it" | "pt" | "nl";

export const LANGUAGES: { id: Lang; label: string; asked: RegExp }[] = [
  { id: "en", label: "English", asked: W("english|ingl[eé]s|anglais|englisch|inglese|engels|angielski") },
  { id: "es", label: "Spanish", asked: W("spanish|español|castellano|espagnol|spanisch|spagnolo|spaans|espanhol") },
  { id: "ca", label: "Catalan", asked: W("catalan|catal[aà]|catalán|katalanisch") },
  { id: "fr", label: "French", asked: W("french|franc[eé]s|fran[cç]ais|franz[oö]sisch|francese|frans") },
  { id: "de", label: "German", asked: W("german|alem[aá]n|allemand|deutsch|tedesco|duits") },
  { id: "it", label: "Italian", asked: W("italian|italiano|italien|italienisch|italiaans") },
  { id: "pt", label: "Portuguese", asked: W("portuguese|portugu[eé]s|portugais|portugiesisch|portoghese|portugees") },
  { id: "nl", label: "Dutch", asked: W("dutch|neerland[eé]s|holand[eé]s|n[eé]erlandais|niederl[aä]ndisch|nederlands") },
];

const LANG_IDS = new Set<Lang>(LANGUAGES.map((lang) => lang.id));

export function isLang(value: unknown): value is Lang {
  return typeof value === "string" && LANG_IDS.has(value as Lang);
}

// ---------------------------------------------------------------- reading a card

/** Postings say "speaks English" in many ways; only count it near a language cue. */
const LANG_CUE = W(
  "speak\\w*|spoken|fluent\\w*|fluency|level|nivel|niveau|idiomas?|languages?|required|requisito|se valora|valorable|bilingual|biling[uü]e|native|nativo|conversational|habla\\w*|parl\\w*|sprich\\w*|spreek\\w*",
);

/** Kinds of place or work on a card. Reads tags set by the source, then the words. */
export function jobFacets(job: Pick<Job, "title" | "company" | "snippet" | "tags" | "localPlace">): Facet[] {
  const found = new Set<Facet>();
  for (const tag of job.tags) if (isFacet(tag)) found.add(tag);
  // A nearby place's snippet is our own disclaimer; only its name and kind say anything.
  const text = job.localPlace
    ? `${job.title}\n${job.company}`
    : `${job.title}\n${job.company}\n${job.snippet.slice(0, 600)}`;
  for (const facet of FACETS) {
    if (found.has(facet.id)) continue;
    if (facet.job.test(text)) found.add(facet.id);
  }
  return [...found];
}

/** Languages the posting asks for. Empty when it doesn't say. */
export function askedLanguages(job: Pick<Job, "title" | "snippet" | "requirements" | "localPlace">): Lang[] {
  if (job.localPlace) return [];
  const text = `${job.title}\n${job.snippet}\n${job.requirements.join("\n")}`;
  if (!LANG_CUE.test(text) && !/\b(?:english|ingl[eé]s|bilingual|biling[uü]e)\b/i.test(job.title)) {
    return [];
  }
  return LANGUAGES.filter((lang) => lang.asked.test(text)).map((lang) => lang.id);
}

// ---------------------------------------------------------------- reading a person

export type Signal = {
  facet: Facet;
  /** 0..1, how sure we are they care about this. */
  weight: number;
  source: "picked" | "hobby" | "done";
  /** The word they wrote that matched, for the reason line. */
  word?: string;
};

export type TasteInput = {
  into?: Facet[];
  hobbies?: string;
  resumeText?: string;
};

function firstMatch(re: RegExp, text: string): string | undefined {
  const hit = text.match(re);
  return hit ? hit[0].trim() : undefined;
}

/** What they told us, as weighted facets. Strongest source wins per facet. */
export function profileSignals(input: TasteInput): Map<Facet, Signal> {
  const out = new Map<Facet, Signal>();
  const put = (signal: Signal) => {
    const prior = out.get(signal.facet);
    if (!prior || prior.weight < signal.weight) out.set(signal.facet, signal);
  };
  const hobbies = (input.hobbies || "").slice(0, 600);
  const done = (input.resumeText || "").slice(0, 4000);
  for (const facet of FACETS) {
    const hobby = hobbies ? firstMatch(facet.person, hobbies) : undefined;
    if (hobby) put({ facet: facet.id, weight: 0.8, source: "hobby", word: hobby });
    // Past work counts on either list: a barista job is "done", and it names the place.
    const did = done ? (firstMatch(facet.person, done) ?? firstMatch(facet.job, done)) : undefined;
    if (did) put({ facet: facet.id, weight: 0.9, source: "done", word: did });
  }
  for (const id of input.into ?? []) {
    if (isFacet(id)) put({ facet: id, weight: 1, source: "picked" });
  }
  return out;
}

// ---------------------------------------------------------------- learning from swipes

export type Learned = Map<Facet, { saves: number; skips: number; lean: number }>;

/**
 * Saves and skips, per facet, with the most recent swipes counting most.
 * `lean` is -1..1: how much they've been saving vs skipping that kind of card.
 */
export function learnFromSwipes(
  saved: Job[],
  skipped: Job[],
): Learned {
  const out: Learned = new Map();
  const add = (jobs: Job[], key: "saves" | "skips") => {
    // Newest last in both lists. Older swipes fade: 40 swipes back counts ~30%.
    jobs.forEach((job, index) => {
      const age = jobs.length - 1 - index;
      const w = Math.pow(0.97, age);
      for (const facet of jobFacets(job)) {
        const row = out.get(facet) ?? { saves: 0, skips: 0, lean: 0 };
        row[key] += w;
        out.set(facet, row);
      }
    });
  };
  add(saved, "saves");
  add(skipped, "skips");
  for (const row of out.values()) {
    // Two imaginary neutral swipes so one save doesn't swing everything.
    // A skip weighs a bit less than a save: people skip for many reasons.
    row.lean = (row.saves - row.skips * 0.7) / (row.saves + row.skips * 0.7 + 2);
  }
  return out;
}

// ---------------------------------------------------------------- scoring a card

export type Taste = {
  signals: Map<Facet, Signal>;
  learned: Learned;
  languages: Lang[];
};

export type TasteFit = {
  /** Points to add to the 0..100 fit score. Can be negative. */
  points: number;
  /** Up to two short, true reasons, strongest first. */
  why: string[];
  /** The facet that best describes the card, for keeping the deck varied. */
  primary: Facet | null;
};

function cap(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

function reasonFor(signal: Signal): string {
  const facet = BY_ID.get(signal.facet);
  if (!facet) return "";
  if (signal.source === "picked") return `You’re into ${facet.noun}`;
  const word = (signal.word || facet.noun).toLowerCase();
  if (signal.source === "done") return `Builds on your ${word} experience`;
  return `You said you like ${word}`;
}

function learnedReason(): string {
  return "You keep saving places like this";
}

export function tasteFit(
  job: Pick<Job, "title" | "company" | "snippet" | "tags" | "localPlace" | "requirements">,
  taste: Taste,
): TasteFit {
  const facets = jobFacets(job);
  const hits = facets
    .map((facet) => taste.signals.get(facet))
    .filter((signal): signal is Signal => Boolean(signal))
    .sort((a, b) => b.weight - a.weight);

  let points = 0;
  const why: string[] = [];

  if (hits.length) {
    points += Math.round(hits[0].weight * 38);
    if (hits.length > 1) points += 6;
    why.push(reasonFor(hits[0]));
    // Past work and a hobby on the same card read as two different reasons.
    const second = hits.find((hit) => hit.source !== hits[0].source);
    if (second) why.push(reasonFor(second));
  }

  let bestLean = 0;
  let bestLeanFacet: Facet | null = null;
  let leanSum = 0;
  for (const facet of facets) {
    const row = taste.learned.get(facet);
    if (!row) continue;
    leanSum += row.lean;
    if (row.lean > bestLean) {
      bestLean = row.lean;
      bestLeanFacet = facet;
    }
  }
  if (facets.length) {
    const lean = leanSum / Math.sqrt(facets.length);
    points += Math.round(Math.max(-1, Math.min(1, lean)) * 24);
  }
  if (bestLeanFacet && bestLean >= 0.35 && (taste.learned.get(bestLeanFacet)?.saves ?? 0) >= 1.8) {
    const line = learnedReason();
    if (!why.length) why.push(line);
    else if (why.length < 2 && !hits.some((hit) => hit.facet === bestLeanFacet)) why.push(line);
  }

  const asked = askedLanguages(job);
  if (asked.length && taste.languages.length) {
    const spoken = asked.filter((lang) => taste.languages.includes(lang));
    if (spoken.length) {
      points += 10;
      const name = LANGUAGES.find((lang) => lang.id === spoken[0])?.label ?? "";
      const line = `They want ${name}, and you speak it`;
      if (why.length < 2) why.push(line);
      else why[1] = line;
    } else {
      points -= 14;
    }
  }

  const primary =
    hits[0]?.facet ??
    bestLeanFacet ??
    // Most specific facet on the card: the one fewest other facets share words with.
    (facets.find((facet) => facet !== "serving" && facet !== "groceries") ?? facets[0] ?? null);

  return { points, why: why.slice(0, 2).map(cap), primary };
}

// ---------------------------------------------------------------- deck order

/**
 * Best first, but never a wall of the same kind of place. A card loses a little
 * for each of the last three cards that share its kind. Stable for ties.
 */
export function diversify<T>(items: { item: T; score: number; kind: Facet | null }[]): T[] {
  const left = [...items];
  const out: T[] = [];
  const recent: (Facet | null)[] = [];
  while (left.length) {
    let best = 0;
    let bestValue = -Infinity;
    for (let i = 0; i < left.length; i++) {
      const { score, kind } = left[i];
      let value = score;
      if (kind) {
        if (recent[recent.length - 1] === kind) value -= 9;
        if (recent[recent.length - 2] === kind) value -= 5;
        if (recent[recent.length - 3] === kind) value -= 3;
      }
      if (value > bestValue) {
        bestValue = value;
        best = i;
      }
    }
    const [picked] = left.splice(best, 1);
    out.push(picked.item);
    recent.push(picked.kind);
  }
  return out;
}

// ---------------------------------------------------------------- search hint

/**
 * Facets worth asking the map for: what they picked or wrote, plus what they keep
 * saving, minus what they keep skipping. Ids only, never their words.
 */
export function preferredFacets(taste: Taste, max = 4): Facet[] {
  const score = new Map<Facet, number>();
  for (const signal of taste.signals.values()) score.set(signal.facet, signal.weight);
  for (const [facet, row] of taste.learned) {
    score.set(facet, (score.get(facet) ?? 0) + row.lean * 0.8);
  }
  return [...score.entries()]
    .filter(([, value]) => value > 0.3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([facet]) => facet);
}

export function preferParam(facets: Facet[]): string {
  return facets.filter(isFacet).slice(0, 6).join(",");
}

export function readPreferParam(value: string | null): Facet[] {
  if (!value) return [];
  return [...new Set(value.split(",").map((part) => part.trim()).filter(isFacet))].slice(0, 6);
}

// ---------------------------------------------------------------- from app state

type TasteState = {
  profile: (TasteInput & { languages?: Lang[] }) | null;
  applications: { jobId: string; swipedAt: string }[];
  skippedIds: string[];
  jobCatalog: Record<string, Job>;
  tasteFrom?: string;
  tasteSkipsFrom?: number;
};

/** Everything the ranking needs, from what's already stored. Pure. */
export function buildTaste(state: TasteState): Taste {
  const from = state.tasteFrom || "";
  // Applications are newest first; learning wants newest last.
  const saved = [...state.applications]
    .filter((app) => !from || app.swipedAt >= from)
    .reverse()
    .map((app) => state.jobCatalog[app.jobId])
    .filter((job): job is Job => Boolean(job));
  const skipped = state.skippedIds
    .slice(Math.min(state.tasteSkipsFrom ?? 0, state.skippedIds.length))
    .map((id) => state.jobCatalog[id])
    .filter((job): job is Job => Boolean(job));
  return {
    signals: profileSignals({
      into: state.profile?.into,
      hobbies: state.profile?.hobbies,
      resumeText: state.profile?.resumeText,
    }),
    learned: learnFromSwipes(saved, skipped),
    languages: (state.profile?.languages ?? []).filter(isLang),
  };
}

