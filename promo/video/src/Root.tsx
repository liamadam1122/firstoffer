import { Composition } from "remotion";
import { Promo, TOTAL } from "./Promo";
import { ChatSkit, OffiReel, KineticES } from "./Concepts";
export const Root = () => (
  <>
    <Composition id="Promo" component={Promo} durationInFrames={TOTAL} fps={60} width={1080} height={1920} />
    <Composition id="ChatSkit" component={ChatSkit} durationInFrames={720} fps={60} width={1080} height={1920} />
    <Composition id="ChatSkitES" component={ChatSkit} defaultProps={{ es: true }} durationInFrames={750} fps={60} width={1080} height={1920} />
    <Composition id="Offi" component={OffiReel} durationInFrames={630} fps={60} width={1080} height={1920} />
    <Composition id="KineticES" component={KineticES} durationInFrames={630} fps={60} width={1080} height={1920} />
  </>
);
