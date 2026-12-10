import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer(process.platform === "linux" ? "swangle" : "angle");
Config.setConcurrency(1);
Config.setTimeoutInMilliseconds(120000);
