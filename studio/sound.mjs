// The only audio input is Kevin MacLeod's original 2016 recording.
// District Four, ISRC USUAN1600039. CC BY 4.0. Edited for length, level and sync.
// https://incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN1600039
// https://creativecommons.org/licenses/by/4.0/
import { spawnSync } from "node:child_process";
import { join } from "node:path";
export const beat = 60 / 176,
  fps = 30,
  start = beat * 24,
  length = beat * 112;
const source =
  "https://incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN1600039";
export function master(folder, audio, output) {
  const args = [
    "-loglevel",
    "error",
    "-y",
    "-framerate",
    String(fps),
    "-i",
    join(folder, "%05d.jpg"),
    "-i",
    audio,
    "-af",
    "atrim=start=" +
      start +
      ":duration=" +
      length +
      ",asetpts=PTS-STARTPTS,afade=t=in:d=0.035,afade=t=out:st=" +
      (length - 1.25) +
      ":d=1.2,volume=-2.5dB",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-preset",
    "fast",
    "-crf",
    "16",
    "-colorspace",
    "bt709",
    "-color_primaries",
    "bt709",
    "-color_trc",
    "bt709",
    "-vf",
    "scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,setsar=1",
    "-c:a",
    "aac",
    "-ar",
    "48000",
    "-b:a",
    "224k",
    "-movflags",
    "+faststart",
    "-t",
    String(length),
    "-metadata",
    "title=LIQUID / Guilhermo",
    "-metadata",
    "artist=Guilhermo",
    "-metadata",
    "comment=Music: District Four by Kevin MacLeod (incompetech.com), CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ | excerpt edited for length, level and sync. " +
      source,
    output,
  ];
  const run = spawnSync(process.env.FFMPEG || "ffmpeg", args, {
    windowsHide: true,
    stdio: "inherit",
  });
  if (run.error) throw run.error;
  if (run.status !== 0) throw Error("FFmpeg exit " + run.status);
}
