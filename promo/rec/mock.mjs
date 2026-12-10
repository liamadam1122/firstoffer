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
  { ...base, id:"ex-2", company:"Rueda Bike Lab", title:"Shop assistant, bikes", location:"Lavapiés, Madrid", distanceKm:1.4, travelLabel:"1.4 km", tags:["bikes","shops"], matchWhy:"Close to you and hands-on", snippet:"Help customers, tidy the floor and learn basic repairs. Bike lovers welcome.", effort:"2 afternoons a week", accent:"#4F6F8C" },
  { ...base, id:"ex-3", company:"Papel & Tinta", title:"Bookshop helper", location:"Chamberí, Madrid", distanceKm:2.1, travelLabel:"2.1 km", tags:["shops","people","design"], matchWhy:"Matches design and shops", snippet:"Shelving, window displays and helping readers find their next book.", effort:"Saturdays", accent:"#5B8A72" },
  { ...base, id:"ex-4", company:"Huerta Viva", title:"Garden centre helper", location:"Arganzuela, Madrid", distanceKm:2.7, travelLabel:"2.7 km", tags:["outdoors"], matchWhy:"You'll do outdoor work", snippet:"Watering, potting and helping customers carry plants. Outdoors most of the day.", effort:"Weekend shifts", accent:"#6A7F5A" },
  { ...base, id:"ex-5", company:"Helados Nube", title:"Ice-cream counter", location:"La Latina, Madrid", distanceKm:0.9, travelLabel:"0.9 km", tags:["food","people"], matchWhy:"Food and people, near you", snippet:"Scoop, serve and keep the counter shining. Summer and weekend hours.", effort:"Evening shifts", accent:"#A06B4F" },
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
