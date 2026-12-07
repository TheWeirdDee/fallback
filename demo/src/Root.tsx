import { Composition } from 'remotion';
import { DemoVideo } from './DemoVideo';

export const RemotionRoot = () => {
  return (
    <Composition
      id="DemoVideo"
      component={DemoVideo}
      durationInFrames={Math.round((Math.round((TOTAL_MS) / 1000) * 30) + 300)}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};

const TOTAL_MS = 2200 + 3200 + 7760 + 8400 + 8560 + 6720 + 8880 + 6720 + 7280 + 8640 + 5040 + 9440 + 1100 * 10;
