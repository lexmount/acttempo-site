export const pilotConfig = {
  cekura: { barge_in: 39, backchannel: 45 },
  miniwob: { tasks: 130, arms: ["typed", "audio"] },
  desktop:
    "https://github.com/showlab/macosworld/tree/e2ca8334b3765537e5c1c428ce57990248a1bb5f",
  voice: "https://github.com/DanielLin94144/Full-Duplex-Bench",
  playback: {
    threshold: 0.003162,
    controls: [0.001, 0.01],
    beforeMs: 250,
    activityMs: 150,
    blockMs: 10,
    silenceMs: 250,
    maxLagSeconds: 1,
  },
  captureHashes: {
    "synthetic_user_interruption/12":
      "68b4305da5e426341c1ee4503d58aa4e00b859c77cba2f33d0608fa81ff118d7",
    "synthetic_user_interruption/2":
      "3011c4fb309f60bae5b33311640f36f4fef2cfb661c63673bfe1289c2a8c4dac",
    "synthetic_user_interruption/5":
      "799addae8a42ca458a7a35b646d5fa3813d28ec65e64c1caa970d70ce3638246",
  },
  streams: 890,
  interruptions: 200,
  shared: 3,
  suite: 231,
  names: [
    "Multiplication",
    "Relative speed",
    "Order of operations",
    "Square root",
    "Sine",
    "Logarithm",
  ],
};
