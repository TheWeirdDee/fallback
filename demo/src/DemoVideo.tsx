import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { END_MS, PAD_MS, SCENES, TITLE_MS, type SceneMeta } from './narration';
import durations from '../narration/durations.json';
import timeline from './timeline.json';

const BG = '#08080a';
const ACCENT = '#7fd6ce';
const INK = '#f5f5f4';
const MUTED = '#a3a3ad';

const font = {
  display: "'Instrument Sans', 'Segoe UI', system-ui, -apple-system, sans-serif",
  mono: "'JetBrains Mono', 'Consolas', monospace",
};

const msOf = (id: string) => (durations as Record<string, number>)[id] ?? 12000;
const videoOf = (id: string) => (timeline as Array<{ id: string; videoMs: number }>).find((t) => t.id === id)?.videoMs ?? 12000;
export const sceneMs = (id: string) => msOf(id) + PAD_MS;
export const totalMs = () => TITLE_MS + SCENES.reduce((a, s) => a + sceneMs(s.id), 0) + END_MS;

function TitleCard({ dur }: { dur: number }) {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ background: `radial-gradient(90% 70% at 50% 35%, #0e1715 0%, ${BG} 70%)`, justifyContent: 'center', alignItems: 'center' }}>
      <div style={{ textAlign: 'center', opacity: o }}>
        <div style={{ fontFamily: font.mono, fontSize: 20, letterSpacing: '0.28em', textTransform: 'uppercase', color: ACCENT }}>X Layer · TapeOut Accelerate</div>
        <div style={{ fontFamily: font.display, fontSize: 148, lineHeight: 1, color: INK, fontWeight: 700, letterSpacing: '-0.04em', marginTop: 22 }}>Fallback</div>
        <div style={{ fontFamily: font.display, fontSize: 38, color: MUTED, marginTop: 22 }}>The whole flow, recorded on a local test chain.</div>
      </div>
      <div style={{ position: 'absolute', bottom: 40, fontFamily: font.mono, fontSize: 17, letterSpacing: '0.14em', color: '#8a8a95' }}>
        LOCAL FORK TEST · NOT X LAYER MAINNET
      </div>
    </AbsoluteFill>
  );
}

function EndCard({ dur }: { dur: number }) {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, 12], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ background: `radial-gradient(90% 70% at 50% 35%, #0e1715 0%, ${BG} 70%)`, justifyContent: 'center', alignItems: 'center' }}>
      <div style={{ textAlign: 'center', opacity: o }}>
        <div style={{ fontFamily: font.display, fontSize: 104, lineHeight: 1, color: INK, fontWeight: 700, letterSpacing: '-0.04em' }}>Fallback</div>
        <div style={{ fontFamily: font.display, fontSize: 30, color: MUTED, marginTop: 22 }}>Open source · MIT · Built on TapeOut DeWEB, X Layer</div>
        <div style={{ fontFamily: font.mono, fontSize: 20, color: ACCENT, marginTop: 34, letterSpacing: '0.05em' }}>operator-production-23820637.up.railway.app</div>
        <div style={{ fontFamily: font.mono, fontSize: 20, color: ACCENT, marginTop: 8, letterSpacing: '0.05em' }}>fallback-recovery.vercel.app</div>
      </div>
    </AbsoluteFill>
  );
}

function SceneBody({ seg, index }: { seg: SceneMeta; index: number }) {
  const { fps } = useVideoConfig();
  const ms = sceneMs(seg.id);
  // The recording is real time; it is sped up (or slowed a little) to sit under its narration.
  const rate = Math.min(40, Math.max(0.75, videoOf(seg.id) / ms));
  const fadeIn = interpolate(useCurrentFrame(), [0, 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ background: BG, opacity: fadeIn }}>
        <OffthreadVideo src={staticFile(`walkthrough/${seg.id}.webm`)} playbackRate={rate} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        <Audio src={staticFile(`narration/${seg.id}.wav`)} />
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(8,8,10,0) 55%, rgba(8,8,10,0.94) 100%)' }} />
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 46, background: 'rgba(8,8,10,0.94)', borderBottom: '1px solid rgba(127,214,206,0.25)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 40px' }}>
          <div style={{ fontFamily: font.mono, fontSize: 16, letterSpacing: '0.16em', color: '#d9d9de' }}>FALLBACK · LOCAL FORK TEST · NOT X LAYER MAINNET</div>
          <div style={{ fontFamily: font.mono, fontSize: 16, letterSpacing: '0.16em', color: ACCENT }}>
            {String(index + 1).padStart(2, '0')} / {String(SCENES.length).padStart(2, '0')}
          </div>
        </div>
        <div style={{ position: 'absolute', left: 72, right: 72, bottom: 54 }}>
          <div style={{ fontFamily: font.mono, fontSize: 18, letterSpacing: '0.2em', textTransform: 'uppercase', color: ACCENT, fontWeight: 600 }}>{seg.kicker}</div>
          <div style={{ fontFamily: font.display, fontSize: 46, lineHeight: 1.1, letterSpacing: '-0.02em', color: INK, fontWeight: 650, marginTop: 12, maxWidth: 1500 }}>{seg.title}</div>
          <div style={{ fontFamily: font.display, fontSize: 25, lineHeight: 1.35, color: MUTED, marginTop: 10, maxWidth: 1450 }}>{seg.subtitle}</div>
        </div>
    </AbsoluteFill>
  );
}

function Scene({ seg, from, index }: { seg: SceneMeta; from: number; index: number }) {
  const { fps } = useVideoConfig();
  const durFrames = Math.round((sceneMs(seg.id) / 1000) * fps);
  return (
    <Sequence from={from} durationInFrames={durFrames} premountFor={30}>
      <SceneBody seg={seg} index={index} />
    </Sequence>
  );
}

export const DemoVideo = () => {
  const { fps } = useVideoConfig();
  const titleFrames = Math.round((TITLE_MS / 1000) * fps);
  const endFrames = Math.round((END_MS / 1000) * fps);
  let cursor = titleFrames;
  const scenes = SCENES.map((seg) => {
    const from = cursor;
    cursor += Math.round((sceneMs(seg.id) / 1000) * fps);
    return { seg, from };
  });
  const frame = useCurrentFrame();
  const total = cursor + endFrames;
  const progress = Math.min(1, frame / total);

  return (
    <AbsoluteFill style={{ background: BG }}>
      <Sequence from={0} durationInFrames={titleFrames}>
        <TitleCard dur={titleFrames} />
      </Sequence>
      {scenes.map(({ seg, from }, i) => (
        <Scene key={seg.id} seg={seg} from={from} index={i} />
      ))}
      <Sequence from={cursor} durationInFrames={endFrames}>
        <EndCard dur={endFrames} />
      </Sequence>
      <div style={{ position: 'absolute', left: 0, bottom: 0, height: 4, width: `${progress * 100}%`, background: ACCENT }} />
    </AbsoluteFill>
  );
};
