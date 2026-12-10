import { continueRender, delayRender, staticFile } from "remotion";
const FACES: [string, string, FontFaceDescriptors][] = [
  ["Fraunces", "fonts/Fraunces.woff2", { weight: "100 900", style: "normal" }],
  ["Fraunces", "fonts/Fraunces-Italic.woff2", { weight: "100 900", style: "italic" }],
  ["Manrope", "fonts/Manrope.woff2", { weight: "200 800" }],
  ["IBM Plex Mono", "fonts/IBMPlexMono-normal-500.woff2", { weight: "500" }],
  ["IBM Plex Mono", "fonts/IBMPlexMono-normal-600.woff2", { weight: "600" }],
];
const handle = delayRender("fonts");
Promise.all(
  FACES.map(async ([fam, file, d]) => {
    const f = new FontFace(fam, `url(${staticFile(file)}) format("woff2")`, d);
    await f.load();
    document.fonts.add(f);
  }),
).then(() => continueRender(handle));
