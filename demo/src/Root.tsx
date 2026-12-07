import { Composition } from 'remotion';
import { DemoVideo, totalMs } from './DemoVideo';

export const RemotionRoot = () => {
  return (
    <Composition
      id="DemoVideo"
      component={DemoVideo}
      durationInFrames={Math.round((totalMs() / 1000) * 30)}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};
