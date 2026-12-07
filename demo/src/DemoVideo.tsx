import { AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { END_MS, PAD_MS, SEGMENTS, TITLE_MS, type Segment } from './narration';

const BG = '#08080a';
const ACCENT = '#7fd6ce';
const INK = '#f5f5f4';
const MUTED = '#a3a3ad';

const font = {
  display: "'Instrument Sans', 'Segoe UI', system-ui, -apple-system, sans-serif",
  mono: "'JetBrains Mono', 'Consolas', monospace",
};

function Fade({ delay = 0, children }: { delay?: number; children: React.ReactNode }) {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [delay, delay + 18], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const y = interpolate(frame, [delay, delay + 22], [22, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return <div style={{ opacity: o, transform: `translateY(${y}px)` }}>{children}</div>;
}

function AccentRule({ delay = 8, width = 72 }: { delay?: number; width?: number }) {
  const frame = useCurrentFrame();
  const w = interpolate(frame, [delay, delay + 16], [0, width], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return <div style={{ width: w, height: 3, background: ACCENT, borderRadius: 2 }} />;
}

function KenBurns({ image, durFrames }: { image: string; durFrames: number }) {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, durFrames], [1.06, 1.16], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const fade = interpolate(frame, [durFrames - 20, durFrames], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Img
        src={staticFile(image)}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${scale})`, opacity: fade }}
      />
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(8,8,10,0.55) 0%, rgba(8,8,10,0.15) 40%, rgba(8,8,10,0.88) 100%)' }} />
    </AbsoluteFill>
  );
}

function Scene({ seg, from }: { seg: Segment; from: number }) {
  const { fps } = useVideoConfig();
  const durFrames = Math.round((seg.durMs + PAD_MS) / 1000 * fps);
  return (
    <Sequence from={from} durationInFrames={durFrames} premountFor={30}>
      {seg.image ? <KenBurns image={seg.image} durFrames={durFrames} /> : <AbsoluteFill style={{ background: `radial-gradient(120% 90% at 50% 0%, #0e1514 0%, ${BG} 60%)` }} />}
      <Audio src={staticFile(`narration/${seg.id}.wav`)} />
      <AbsoluteFill style={{ padding: 96, justifyContent: 'flex-end' }}>
        <Fade delay={6}>
          <div style={{ fontFamily: font.mono, fontSize: 20, letterSpacing: '0.22em', textTransform: 'uppercase', color: ACCENT, fontWeight: 600 }}>{seg.kicker}</div>
        </Fade>
        <Fade delay={12}>
          <h1 style={{ fontFamily: font.display, fontSize: 96, lineHeight: 1.02, letterSpacing: '-0.03em', color: INK, fontWeight: 650, margin: '24px 0 0', maxWidth: 1400 }}>{seg.title}</h1>
        </Fade>
        <Fade delay={20}>
          <div style={{ marginTop: 28 }}>
            <AccentRule delay={20} width={72} />
          </div>
        </Fade>
        <Fade delay={26}>
          <p style={{ fontFamily: font.display, fontSize: 40, lineHeight: 1.3, color: MUTED, margin: '20px 0 0', maxWidth: 1250 }}>{seg.subtitle}</p>
        </Fade>
      </AbsoluteFill>
    </Sequence>
  );
}

function TitleCard({ from, dur }: { from: number; dur: number }) {
  const frame = useCurrentFrame();
  const p = spring({ frame, fps: 30, config: { damping: 200 } });
  const logoScale = interpolate(p, [0, 1], [0.9, 1]);
  const fade = interpolate(frame, [dur - 18, dur], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <Sequence from={from} durationInFrames={dur}>
      <AbsoluteFill style={{ background: `radial-gradient(100% 80% at 50% 30%, #0e1715 0%, ${BG} 70%)`, justifyContent: 'center', alignItems: 'center', opacity: fade }}>
        <div style={{ textAlign: 'center', transform: `scale(${logoScale})` }}>
          <div style={{ fontFamily: font.mono, fontSize: 22, letterSpacing: '0.3em', textTransform: 'uppercase', color: ACCENT }}>X Layer · TapeOut Accelerate</div>
          <div style={{ fontFamily: font.display, fontSize: 180, lineHeight: 1, color: INK, fontWeight: 700, letterSpacing: '-0.04em', marginTop: 28 }}>Fallback</div>
          <div style={{ fontFamily: font.display, fontSize: 44, color: MUTED, marginTop: 28 }}>A second way in to your website, verified on X Layer.</div>
        </div>
      </AbsoluteFill>
    </Sequence>
  );
}

function EndCard({ from, dur }: { from: number; dur: number }) {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [0, 16], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <Sequence from={from} durationInFrames={dur}>
      <AbsoluteFill style={{ background: `radial-gradient(100% 80% at 50% 30%, #0e1715 0%, ${BG} 70%)`, justifyContent: 'center', alignItems: 'center', opacity: fade }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontFamily: font.display, fontSize: 120, lineHeight: 1, color: INK, fontWeight: 700, letterSpacing: '-0.04em' }}>Fallback</div>
          <div style={{ fontFamily: font.display, fontSize: 34, color: MUTED, marginTop: 24 }}>Open source · MIT · Built on TapeOut DeWEB, X Layer</div>
          <div style={{ fontFamily: font.mono, fontSize: 22, color: ACCENT, marginTop: 40, letterSpacing: '0.06em' }}>operator-production-23820637.up.railway.app</div>
          <div style={{ fontFamily: font.mono, fontSize: 22, color: ACCENT, marginTop: 8, letterSpacing: '0.06em' }}>fallback-recovery.vercel.app</div>
        </div>
      </AbsoluteFill>
    </Sequence>
  );
}

export const DemoVideo = () => {
  const { fps } = useVideoConfig();
  const titleFrames = Math.round(TITLE_MS / 1000 * fps);
  const endFrames = Math.round(END_MS / 1000 * fps);

  let cursor = titleFrames;
  const scenes = SEGMENTS.map((seg) => {
    const from = cursor;
    cursor += Math.round((seg.durMs + PAD_MS) / 1000 * fps);
    return { seg, from };
  });
  const totalFrames = cursor + endFrames;

  return (
    <AbsoluteFill style={{ background: BG }}>
      <TitleCard from={0} dur={titleFrames} />
      {scenes.map(({ seg, from }) => (
        <Scene key={seg.id} seg={seg} from={from} />
      ))}
      <EndCard from={cursor} dur={endFrames} />
      <div style={{ position: 'absolute', bottom: 24, right: 32, fontFamily: font.mono, fontSize: 16, color: '#4a4a52' }}>total {Math.round(totalFrames / fps)}s</div>
    </AbsoluteFill>
  );
};
