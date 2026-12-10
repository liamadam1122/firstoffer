// Stand-in data for promo footage. Invented places; video labels them "example listings".
export const PROFILE = {
  name: "Lucía", locationPref: "Madrid, Spain", workStyle: "onsite",
  interests: ["design","marketing"], likes: ["food","shops","people"], willDo: ["food","shops","people","outdoors"],
  hoursWanted: "shifts", maxDistance: 3, distanceUnit: "km", hobbies: "Making coffee at home for 2 years", phone: "600 123 456", availability: "Saturdays and Sundays, 9:00–14:00",
  email: "lucia.example@mail.com", resumeText: "Helped at my aunt's café on summer weekends. Volunteer at the school library. Speak Spanish and English.",
  createdAt: "2026-12-01T10:00:00.000Z", geo: { lat: 40.4168, lng: -3.7038, label: "Madrid" },
};
const base = { remote:false, kind:"help-wanted", type:"help", deadline:"", requirements:["Weekend availability","Friendly with customers"], sourceName:"Example", applyUrl:"https://example.com", sourceUrl:"https://example.com", lat:40.42, lng:-3.70 };
export const JOBS = [
  { ...base, id:"ex-1", company:"Café Brasa", title:"Weekend barista helper", location:"Malasaña, Madrid", distanceKm:0.6, travelLabel:"0.6 km", tags:["food","people"], matchWhy:"You said you like coffee and people", snippet:"Small neighbourhood café looking for a weekend helper: coffee, tables, smiles. We train you.", effort:"Sat–Sun mornings", accent:"#C47B5A" },
  { ...base, id:"ex-2", company:"Terraza Olivo", title:"Waiter, summer terrace", location:"La Latina, Madrid", distanceKm:0.9, travelLabel:"0.9 km", tags:["food","people"], matchWhy:"Food and people, near you", snippet:"Take orders and serve drinks on a busy terrace. Fast, friendly, fun team.", effort:"Evening shifts", accent:"#A06B4F" },
  { ...base, id:"ex-3", company:"Moda Norte", title:"Shop assistant, clothing", location:"Chamberí, Madrid", distanceKm:1.8, travelLabel:"1.8 km", tags:["shops","people","design"], matchWhy:"Matches shops and design", snippet:"Fold, restock and help customers find their size. Staff discount included.", effort:"Saturdays", accent:"#7A5E78" },
  { ...base, id:"ex-4", company:"Hostal Lumbre", title:"Hotel reception helper", location:"Sol, Madrid", distanceKm:1.1, travelLabel:"1.1 km", tags:["people"], matchWhy:"You speak English and Spanish", snippet:"Greet guests, hand out keys and answer questions in English and Spanish.", effort:"Weekend mornings", accent:"#4F6F8C" },
  { ...base, id:"ex-5", company:"Rueda Express", title:"Bike delivery rider", location:"Lavapiés, Madrid", distanceKm:1.4, travelLabel:"1.4 km", tags:["bikes","outdoors"], matchWhy:"Outdoors and on a bike", snippet:"Deliver orders from local shops by bike. Bike and helmet provided.", effort:"2 afternoons a week", accent:"#3F6B63" },
  { ...base, id:"ex-6", company:"Super Barrio", title:"Shelf stacker, supermarket", location:"Arganzuela, Madrid", distanceKm:2.2, travelLabel:"2.2 km", tags:["shops"], matchWhy:"Close to you, simple shifts", snippet:"Restock shelves and help at the till during busy hours.", effort:"Early weekend shifts", accent:"#6A7F5A" },
  { ...base, id:"ex-7", company:"Cine Avenida", title:"Cinema usher", location:"Gran Vía, Madrid", distanceKm:1.6, travelLabel:"1.6 km", tags:["people"], matchWhy:"Evenings, with people", snippet:"Check tickets, guide people to seats and keep the screens tidy.", effort:"Friday and Saturday nights", accent:"#8B6B4F" },
  { ...base, id:"ex-8", company:"Campamento Sierra", title:"Summer camp monitor", location:"Sierra de Guadarrama", distanceKm:2.9, travelLabel:"2.9 km meeting point", tags:["outdoors","people"], matchWhy:"Outdoors and with kids", snippet:"Lead games and hikes for kids aged 8–12. Training before camp starts.", effort:"July, weekdays", accent:"#5B8A72" },
];
export function state() {
  return {
    profile: PROFILE, skippedIds: [], applications: [], freeRightSwipesUsed: 0, jobCatalog: {}, wanted: [],
    billing: { plan: "monthly", active: true, sessionId: "cs_test_promo" }, unlockDay: "2026-12-10", unlocksToday: 0,
    clientRef: "fo_promo12345",
  };
}
export async function mockRoutes(page) {
  await page.route("**/api/jobs**", r => r.fulfill({ json: { jobs: JOBS, paid: true, note: "" } }));
  await page.route("**/api/billing/status**", r => r.fulfill({ json: { configured: true, active: true, plan: "monthly" } }));
  await page.route("**/api/email/find**", r => r.fulfill({ json: { to: "hola@example.com", foundOn: "https://example.com" } }));
  await page.route("**/api/geocode**", r => r.fulfill({ json: { lat: 40.4168, lng: -3.7038, label: "Madrid, Spain" } }));
  await page.route("**/api/nearby**", r => r.fulfill({ json: { places: [] } }));
}
export async function seed(context) {
  const s = state();
  await context.addInitScript(([k, v]) => { if (!sessionStorage.getItem("seeded")) { localStorage.setItem(k, v); sessionStorage.setItem("seeded","1"); } }, ["firstoffer-state-v2", JSON.stringify(s)]);
}
