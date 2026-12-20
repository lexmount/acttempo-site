export const studies = [
  {id:"miniwob", source:"miniwob-standalone", file:"standalone.json", count:260},
  {id:"cekura", source:"cekura-action", file:"actions.json", count:84},
  {id:"full-duplex-bench", source:"fdb-action", file:"fdb-action.json", count:498,
    groups:[["user_interruption",200,"barge_in"],["synthetic_user_interruption",200,"barge_in"],["user_backchannel",98,"backchannel"]]},
  {id:"macosworld", source:"mac-desktop", file:"mac-desktop.json", count:168, tasks:231},
  {id:"full-duplex-audio", source:"fdb-acoustic", file:"fdb-acoustic.json", count:400, perArm:200},
];
