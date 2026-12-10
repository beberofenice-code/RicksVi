import React from "react";
import { Composition } from "remotion";
import { CastShowcase } from "./scenes/CastShowcase";
import { FRYSCRAPER_FRAMES, FryscraperShort } from "./scenes/FryscraperShort";
import { FPS, HEIGHT, WIDTH } from "./scenes/fryscraperStory";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="FryscraperShort"
        component={FryscraperShort}
        durationInFrames={FRYSCRAPER_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="CastShowcase"
        component={CastShowcase}
        durationInFrames={3}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
    </>
  );
};
