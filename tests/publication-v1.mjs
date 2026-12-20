export const counts = [
    [[[226,260],[112,130],[114,130]],[[164,260],[88,130],[76,130]]],
    [[[74,84],[30,39],[44,45]],[[57,84],[22,39],[35,45]]],
    [[[475,498],[382,400],[93,98]],[[375,498],[287,400],[88,98]]],
    [[[128,168],[33,37],[23,29],[22,29],[10,16],[9,13],[8,12],[19,24],[4,8]],
     [[22,168],[5,37],[4,29],[4,29],[0,16],[0,13],[2,12],[6,24],[1,8]]],
    [[[0,400],[0,200],[0,200]],[[399,400],[199,200],[200,200]]],
  ];
export const scores = {miniwob:"86.9%",cekura:"88.1%","full-duplex-bench":"95.4%",macosworld:"76.2%","full-duplex-audio":"99.75%"};
export const recordings = {cekura:45,fullDuplex:890};

export const cases = [
  ["miniwob", ["overall","typed","spoken"], 1],
  ["cekura", ["overall","stop","continue"], 1],
  ["full-duplex-bench", ["overall","stop","continue"], 1],
  ["macosworld", ["overall","sys_apps","sys_and_interface","file_management","productivity","multi_apps","media","safety","advanced"], 1],
  ["full-duplex-audio", ["overall","human","synthetic"], 2],
].map(([id,metrics,decimals],i)=>({id,metrics,decimals,expected:counts[i]}));
