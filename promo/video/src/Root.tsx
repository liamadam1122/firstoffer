import { Composition } from "remotion";
import { Lucia } from "./Story";
import { StreetInterview } from "./Street";
import { MumChat } from "./Mum";
import { RealPeople } from "./Real";
import { Promo, TOTAL } from "./Promo";
import { ChatSkit, OffiReel, KineticES } from "./Concepts";
import { TierList, Study, MoneyTaps, NotesFix, Countdown } from "./Formats";
export const Root = () => (
  <>
    <Composition id="Promo" component={Promo} durationInFrames={TOTAL} fps={60} width={1080} height={1920} />
    <Composition id="ChatSkit" component={ChatSkit} durationInFrames={720} fps={60} width={1080} height={1920} />
    <Composition id="ChatSkitES" component={ChatSkit} defaultProps={{ es: true }} durationInFrames={750} fps={60} width={1080} height={1920} />
    <Composition id="Offi" component={OffiReel} durationInFrames={630} fps={60} width={1080} height={1920} />
    <Composition id="KineticES" component={KineticES} durationInFrames={630} fps={60} width={1080} height={1920} />
    <Composition id="TierList" component={TierList} durationInFrames={960} fps={60} width={1080} height={1920} />
    <Composition id="TierListES" component={TierList} defaultProps={{ es: true }} durationInFrames={960} fps={60} width={1080} height={1920} />
    <Composition id="Countdown" component={Countdown} durationInFrames={1140} fps={60} width={1080} height={1920} />
    <Composition id="CountdownES" component={Countdown} defaultProps={{ es: true }} durationInFrames={1140} fps={60} width={1080} height={1920} />
    <Composition id="RealPeople" component={RealPeople} durationInFrames={1050} fps={60} width={1080} height={1920} />
    <Composition id="MumChat" component={MumChat} durationInFrames={1170} fps={60} width={1080} height={1920} />
    <Composition id="StreetInterview" component={StreetInterview} durationInFrames={1200} fps={60} width={1080} height={1920} />
    <Composition id="Lucia" component={Lucia} durationInFrames={1020} fps={60} width={1080} height={1920} />
    <Composition id="Study" component={Study} durationInFrames={720} fps={60} width={1080} height={1920} />
    <Composition id="MoneyTaps" component={MoneyTaps} durationInFrames={660} fps={60} width={1080} height={1920} />
    <Composition id="NotesFix" component={NotesFix} durationInFrames={750} fps={60} width={1080} height={1920} />
  </>
);
