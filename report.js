const S = JSON.parse(document.querySelector("#study").textContent);
const el = (id) => document.getElementById(id);
let zh = navigator.language.startsWith("zh");
const t = (en, cn) => (zh ? cn : en);
const e = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const missingValue = (x) => x === null || x === undefined;
const pct = (n, d = 1) =>
  missingValue(n) || !d ? "–" : ((100 * n) / d).toFixed(1) + "%";
const sum = (a, k) => a.reduce((n, r) => n + Number(r[k]), 0);
const total = (a, k = "passed") => sum(a, k) + " / " + a.length;
const wer = (a) => pct(sum(a, "edits"), sum(a, "words"));
const unique = (a) => [...new Set(a)];
const group = (a, k) =>
  unique(a.map((r) => r[k])).map((v) => [v, a.filter((r) => r[k] === v)]);
const link = (url, title) => `<a href="${e(url)}">${e(title)} ↗</a>`;
const jump = (url, title) => `<a href="#${e(url)}">${e(title)} →</a>`;
const panel = (body) => '<section class="panel">' + body + "</section>";
const lead = (title, text) => `<h1>${title}</h1><p class="lead">${text}</p>`;
const h = (x) => "<h2>" + x + "</h2>";
const pre = (x) =>
  "<pre>" +
  e(typeof x === "string" ? x : JSON.stringify(x, null, 2)) +
  "</pre>";
const badge = (v, x) =>
  `<span class="${v ? "good" : "bad"}">${e(x ?? (v ? t("Pass", "完成") : t("Miss", "未完成")))}</span>`;
const table = (headers, rows) =>
  `<div class="scroller"><table><thead><tr>${headers.map((v) => "<th>" + v + "</th>").join("")}</tr></thead><tbody>${rows.map((r) => "<tr>" + r.map((v) => "<td>" + v + "</td>").join("") + "</tr>").join("")}</tbody></table></div>`;
const wrap = (x) => '<div class="wrapped">' + e(x) + "</div>";
const img = (hash, alt) =>
  hash
    ? `<img alt="${e(alt)}" src="${S.local ? S.images[hash] : "screens/" + hash + ".png"}">`
    : "";
const bar = (title, n, d) =>
  `<div class="bar"><strong>${title}</strong><div class="track"><i style="width:${pct(n, d)}"></i></div><span>${n} / ${d}</span><b>${pct(n, d)}</b></div>`;
const mode = (v) =>
  ({
    typed: t("Typed", "文字输入"),
    ptt: t("Push-to-talk", "按住说话"),
    listen: t("Continuous", "持续监听"),
    audio: t("Spoken", "语音输入"),
  })[v];
const modes = ["typed", "ptt", "listen"];
const suites = ["Talk2AgentBench", "macOSWorld", "OSWorld"];
const tasks = S.trials.filter((r) => r.case !== "chat");
const meta = () => ({
  home: t("Overview", "总览"),
  coverage: t("Benchmark coverage", "评测覆盖范围"),
  grid: t("Skydive recording", "Skydive 录像"),
  gui: t("Interface tasks", "界面任务"),
  actions: t("Voice controls", "语音对照"),
  speech: t("Transcription", "语音转写"),
  turns: t("Turn-taking", "轮次与打断"),
  stream: t("Freefall Live", "实时模式"),
  live: t("Live audio & video", "实时音视频"),
  latency: t("Timing", "响应时间"),
  methods: t("Methods & sources", "方法与来源"),
});

const official = "https://openai.com/index/meet-skydive/";
const omni =
  "https://huggingface.co/datasets/CentificResearchLab/duplex-world-omni/tree/9b24d2f994f6e3b70d52e83f1918a29e25843a0d";
const talk =
  "https://huggingface.co/datasets/tterumiimurett1/Talk2AgentBench/blob/a521bf8725f37cce415f3f20c790f471b4574fc4/";
const fdb =
  "https://huggingface.co/datasets/zhaochenyang20/full-duplex-bench/tree/800e9b2d5493880fdd9e3396e9586344ed707ea8";
const ff =
  "https://github.com/walidboulanouar/freefall/tree/9f629e494186bab87a19731037c3d03981a15d91";
const gh = "https://github.com/lexmount/livestage";
const voiceNote = () =>
  t(
    "All three voices said “Select the green button.” Freefall transcribed each request correctly. Its local command filter ignored all three in continuous mode.",
    "三个声音说出 “Select the green button.”，Freefall 都转写正确。持续监听时，本地指令过滤器把三次请求都忽略了。",
  );
const requestsFor = (mode) => tasks.filter((r) => r.mode === mode);
const summary = () =>
  panel(
    '<div class="tag">' +
      t(
        "Completed requests · 7 tasks × 3 repetitions",
        "完成请求数 · 7 项任务 × 3 次重复",
      ) +
      "</div>" +
      modes
        .map((m) => {
          const a = requestsFor(m);
          return bar(mode(m), sum(a, "passed"), a.length);
        })
        .join(""),
  );
function research() {
  const rows = [
    [
      t("Speech and turn-taking", "语音对话"),
      link("https://full-duplex-bench.github.io/", "Full-Duplex-Bench"),
      link("https://arxiv.org/abs/2609.38867", "Talk2AgentBench"),
      t(
        "Test pauses and interruptions on a shared clock. Use a separate transcription metric to isolate word changes.",
        "用同一个时钟衡量停顿和打断，另测转写以定位文字变化。",
      ),
    ],
    [
      t("Streaming perception", "持续感知"),
      link("https://github.com/JoeLeelyf/OVO-Bench", "OVO-Bench"),
      link(
        "https://github.com/OpenBMB/MiniCPM-o/blob/main/docs/minicpm_o4dot5_en.md",
        "MiniCPM-o 4.5",
      ),
      t(
        "Check whether a model recalls a past event and waits for a future cue. A video question alone cannot verify a click.",
        "检验模型能否记住过去的事件，等到未来的提示再回答。视频问答无法验证操作是否完成。",
      ),
    ],
    [
      t("Desktop state", "桌面操作"),
      link("https://github.com/showlab/macosworld", "macOSWorld"),
      link("https://github.com/xlang-ai/OSWorld-V2", "OSWorld v2"),
      t(
        "Prefer native Mac apps for product tests. Use an isolated OSWorld environment for longer workflows and independent end-state grading.",
        "产品测试优先用 Mac 原生应用。长流程用隔离的 OSWorld 环境，独立检查最终状态。",
      ),
    ],
    [
      t("Live actions", "实时交互与执行"),
      link("https://arxiv.org/abs/2612.14354", "DuplexWorld-Omni"),
      link(
        "https://openai.com/index/introducing-gpt-live-1-in-the-api/",
        "GPT Live 1",
      ),
      t(
        "Score the entire call, including screen changes, corrections and remaining side effects. A model API and a desktop application can use different tools.",
        "整段通话按屏幕变化、纠正指令和残留操作一起评分。模型接口和桌面产品可调用的工具不同。",
      ),
    ],
  ];
  return (
    h(t("Choosing a benchmark", "各类测试如何选型")) +
    table(
      [
        t("Track", "方向"),
        t("Suite", "基准"),
        t("Related work", "参考"),
        t("What to check", "判断依据"),
      ],
      rows.map((x) => [...x.slice(0, 3), wrap(x[3])]),
    )
  );
}
const cekSource =
  "https://huggingface.co/datasets/cekura/turn-taking-bench/tree/f629c591adcd0a94e223e6ea72654400aa9cb8c5";
function coverage(section, id) {
  const missing = t("No run", "未运行");
  const tasks = S.longSpeech;
  if (section === "long") {
    const row = tasks.find((x) => x.sha === id);
    if (row)
      return details(
        "coverage/long",
        row.task + " · " + row.speaker,
        row,
        link(
          talk + "wildclawbench/human_recordings/" + row.file,
          t("Source audio", "原始音频"),
        ) +
          "<p>" +
          row.seconds.toFixed(1) +
          " s · " +
          row.edits +
          " / " +
          row.words +
          " · " +
          wer([row]) +
          "</p>" +
          (S.local ? pre(row.reference) + pre(row.text || row.error) : ""),
      );
    const byLength = [
      tasks.filter((x) => x.seconds <= 30),
      tasks.filter((x) => x.seconds > 30),
    ];
    return (
      jump("coverage", t("Coverage", "覆盖范围")) +
      h("Talk2AgentBench · WildClawBench") +
      "<p>" +
      t(
        "The 36 English-led scripts include two with Chinese passages. Each has ten readers and two URL-reading conditions. Identical recordings count once. The publisher marks synthetic repairs in ",
        "36 条以英文为主的脚本中有两条包含中文段落。每条由十人朗读，网址有两种读法。完全相同的录音只计一次。发布方标记了含合成修补的录音，共 ",
      ) +
      sum(tasks, "repaired") +
      t(
        " of the 420 distinct clips. Word edits compare English letters and digits with the original script. Read-aloud variations and spoken URLs can also produce edits.",
        " 条。按原始脚本中的英文字母和数字计算词编辑距离，网址读法及朗读差异也会增加误差。",
      ) +
      "</p>" +
      table(
        [
          t("Recording", "录音"),
          "N",
          t("Script words", "脚本词数"),
          t("Edits", "编辑次数"),
          t("Edit rate", "编辑率"),
        ],
        [
          [t("All unique", "全部去重"), tasks],
          ["≤ 30 s", byLength[0]],
          ["> 30 s", byLength[1]],
          ...["free_url", "prescribed_url"].map((c) => [
            c,
            tasks.filter((x) => x.conditions.includes(c)),
          ]),
        ].map(([k, a]) => [
          k,
          a.length,
          sum(a, "words"),
          sum(a, "edits"),
          wer(a),
        ]),
      ) +
      h(t("What happens after 30 seconds?", "超过 30 秒后发生了什么？")) +
      "<p>" +
      t(
        "All three voices produced both commands when spoken together. When the second command started at 31 seconds, Freefall returned only the first. On six recordings longer than 75 seconds, the full transcript matched the first 30 seconds alone in ",
        "三种声音连续说出两条指令时都能识别。第二条从第 31 秒开始时，三次都只返回了第一条。另取六段超过 75 秒的录音，整段和前 30 秒转写完全相同的有 ",
      ) +
      total(S.windowTest, "same") +
      t(
        ". Decoding seconds 30–60 alone produced additional text in ",
        "。单独识别第 30–60 秒得到额外文字的有 ",
      ) +
      total(S.windowTest, "more") +
      t(
        ". This result applies to one local Whisper Small push-to-talk configuration.",
        "。此结果只适用于本次本地 Whisper Small 按键说话配置。",
      ) +
      "</p>" +
      "<details><summary>" +
      t("Paired recordings", "录音对照") +
      "</summary>" +
      pre(S.cutoff) +
      S.windowTest
        .map((x) => jump("coverage/long/" + x.sha, x.sha.slice(0, 10)))
        .join(" · ") +
      "</details>" +
      explorer(
        tasks,
        [["speaker", t("Reader", "朗读者")]],
        [
          t("Task", "任务"),
          t("Reader", "朗读者"),
          "s",
          t("Edits", "编辑次数"),
          t("Edit rate", "编辑率"),
        ],
        (x) => [
          jump("coverage/long/" + x.sha, x.task),
          e(x.speaker),
          x.seconds.toFixed(1),
          x.edits,
          wer([x]),
        ],
      )
    );
  }
  if (section === "calls") {
    const row = S.calls.find((x) => x.id === id);
    if (row)
      return details(
        "coverage/calls",
        row.id + " · " + row.script,
        row,
        link(cekSource, "Cekura") + pre(row.cues) + pre(row.events),
      );
    const endpoints = S.calls.filter((x) =>
      ["long_turns", "turn_ends", "pauses"].includes(x.family),
    );
    const count = (kind, fn) => {
      const a = endpoints.flatMap((x) => x.cues[kind].map((c) => fn(x, c)));
      return a.filter(Boolean).length + " / " + a.length;
    };
    return (
      jump("coverage", t("Coverage", "覆盖范围")) +
      h("Cekura · Freefall Live") +
      "<p>" +
      t(
        "Each call replayed the caller channel in real time. The model could reply but could not execute tools. A received packet may contain silence. The 21 cut-in and backchannel calls used fixed timing, so they cannot measure whether the speaker stopped in response to a live interruption.",
        "每通电话按原速播放来电者声道，模型可以回复，工具调用不执行。接收的音频包可能包含静音。21 通打断和附和电话使用固定时间轴，无法测量客户端是否因实时插话而停声。",
      ) +
      "</p>" +
      h(t("24 end-of-turn calls", "24 通轮次判断电话")) +
      table(
        [t("Packet arrival", "音频到达时间"), t("Events", "事件数")],
        [
          [
            t("Any audio packet in an annotated pause", "停顿内收到音频包"),
            count("negative", (x, c) =>
              x.stream.some(([ts]) => ts >= c.start_s && ts < c.end_s),
            ),
          ],
          [
            t(
              "Any packet within 1 s after a turn ended",
              "轮次结束后 1 秒内收到音频包",
            ),
            count("positive", (x, c) =>
              x.stream.some(([ts]) => ts >= c.time_s && ts < c.time_s + 1),
            ),
          ],
        ],
      ) +
      "<p>" +
      t(
        "These are packet counts by cue. Cekura uses a separate scorer and live timing for its leaderboard.",
        "按标注事件统计是否收到音频。Cekura 榜单另用官方评分器及实时打断协议。",
      ) +
      "</p>" +
      explorer(
        S.calls,
        [["family", t("Behavior", "行为")]],
        [
          "ID",
          t("Behavior", "行为"),
          t("Voice", "声音"),
          t("Packets", "音频包"),
          t("Max lag", "最大延迟"),
        ],
        (x) => [
          jump("coverage/calls/" + x.id, x.id),
          e(x.family),
          e(x.voice),
          x.stream.length,
          Math.round(x.maxLag * 1000) + " ms",
        ],
      )
    );
  }
  const tracks = [
    [
      t("Speech and turn-taking", "语音与轮次"),
      [
        [
          "Talk2AgentBench",
          talk,
          t("English human audio", "英文真人录音"),
          jump("speech", "OSWorld 1,755") +
            " · " +
            jump("coverage/long", "WildClawBench 420"),
        ],
        [
          "Full-Duplex-Bench",
          fdb,
          t("Public audio", "公开录音"),
          jump("turns", t("890 detector trials", "890 条语音检测")) +
            " · " +
            jump("stream", t("337 live replays", "337 条实时回放")),
        ],
        [
          "Cekura",
          cekSource,
          t("45 public calls", "45 通公开电话"),
          jump("coverage/calls", t("45 fixed replays", "45 通定时回放")),
        ],
      ],
    ],
    [
      t("Streaming perception", "持续多模态感知"),
      [
        [
          "OVO-Bench",
          "https://github.com/JoeLeelyf/OVO-Bench",
          t("3,100 queries", "3,100 问"),
        ],
        [
          "VideoFDB",
          "https://arxiv.org/abs/2605.30256",
          t("237 clips", "237 段视频"),
        ],
        [
          "AV-DuplexBench",
          "https://arxiv.org/abs/2612.11004",
          t("845 clips", "845 段视频"),
        ],
      ],
    ],
    [
      t("Desktop and GUI actions", "桌面与界面操作"),
      [
        [
          "macOSWorld",
          "https://github.com/showlab/macosworld",
          t("231 Mac tasks", "231 个 Mac 任务"),
          jump("speech", t("Instructions only", "仅转写指令")),
        ],
        [
          "OSWorld",
          "https://github.com/xlang-ai/OSWorld",
          t("368 pinned tasks", "固定版本 368 题"),
          jump("speech", t("Instructions only", "仅转写指令")),
        ],
        [
          "MiniWoB++",
          "https://github.com/Farama-Foundation/miniwob-plusplus",
          t("130 HTML tasks", "130 个网页任务"),
          jump(
            "gui",
            t("130 × 2 inputs, one seed", "130 题 × 两种输入，单种子"),
          ),
        ],
      ],
    ],
    [
      t("Spoken tasks with screen feedback", "语音、屏幕与操作闭环"),
      [
        [
          "DuplexWorld-Omni",
          "https://arxiv.org/abs/2612.14354",
          t("360 tasks, 134 on computers", "360 题，含 134 个电脑任务"),
        ],
        [
          "VisualWebArena",
          "https://github.com/web-arena-x/visualwebarena",
          t("910 tasks · spoken adaptation", "910 题，需适配语音"),
        ],
        [
          "WorkArena L1",
          "https://github.com/ServiceNow/WorkArena",
          t(
            "19,912 instances · spoken adaptation",
            "19,912 个实例，需适配语音",
          ),
        ],
      ],
    ],
  ];
  return (
    lead(
      t("Benchmark coverage", "评测覆盖范围"),
      t(
        "Both products completed a MiniWoB++ evaluation at one seed. An empty result means no trial, never a failed task.",
        "两款产品均已完成 MiniWoB++ 单种子全量测试。未运行的任务不计为失败。",
      ),
    ) +
    tracks
      .map(
        ([name, items]) =>
          h(name) +
          table(
            [t("Benchmark", "基准"), t("Scope", "范围"), "Skydive", "Freefall"],
            items.map(([name, url, desc, measured]) => [
              link(url, name),
              wrap(desc),
              name === "MiniWoB++"
                ? jump("gui/paired", t("130 tasks", "130 题"))
                : missing,
              measured || missing,
            ]),
          ),
      )
      .join("") +
    "<p>" +
    t(
      "The Skydive video is a published demonstration. The nine DuplexWorld-Omni systems are external results. Neither supplies a product trial. VisualWebArena and WorkArena have application graders but need spoken inputs and continuous screen capture for this comparison.",
      "Skydive 视频来自公开演示。DuplexWorld-Omni 的九套系统数据来自第三方。两者都不算参评产品实测。VisualWebArena 和 WorkArena 提供任务评分器，本对比还需接入语音和连续屏幕输入。",
    ) +
    "</p>" +
    h(t("Reproducing a Mac desktop", "复现 Mac 测试环境")) +
    "<p>" +
    t(
      "macOSWorld’s published setup uses AWS. The runner also supports VMware snapshot restore. The English tasks reference two starting states, 133 on the standard snapshot and 98 on the snapshot with additional apps. Fourteen tasks carry an EC2 flag. The pinned runner leaves that filter disabled. A clean macOS installation alone lacks the prepared app data and files.",
      "macOSWorld 的公开部署使用 AWS，运行器还保留 VMware 快照恢复功能。英文任务中，133 题依赖标准快照，98 题依赖额外预装应用的快照。14 题带有 EC2 标记，固定版本没有启用该筛选。仅安装干净的 macOS 缺少预置应用数据和文件。",
    ) +
    "</p>" +
    link(
      "https://github.com/showlab/macosworld/blob/e2ca8334b3765537e5c1c428ce57990248a1bb5f/utils/run_task.py#L79-L108",
      t("Snapshot restoration", "快照恢复"),
    ) +
    " · " +
    link(
      "https://huggingface.co/datasets/nvidia/video-full-duplex-benchmark",
      t("VideoFDB access request", "VideoFDB 申请入口"),
    ) +
    " · " +
    jump("grid", t("Published video", "公开视频")) +
    " · " +
    jump("live", t("External results", "第三方结果"))
  );
}

function pairedTasks(arm = "typed") {
  const byId = new Map(
    (arm === "audio" ? S.skydiveSpoken : S.skydiveWob).map((x) => [x.id, x]),
  );
  return S.wob
    .filter((x) => x.arm === arm)
    .map((x) => {
      const sky = byId.get(x.id);
      return { ...x, sky, full: sky.raw === 1 };
    });
}
function spokenSummary() {
  const rows = pairedTasks("audio"),
    same = rows.filter((x) => x.sky.query === x.reference);
  const denied = rows.filter(
    (x) =>
      x.status === "stopped" && x.trace.some((s) => s.startsWith("DENIED ")),
  );
  const remaining = rows.filter((x) => !denied.includes(x));
  const byId = new Map(pairedTasks().map((x) => [x.id, x]));
  const change = (key, from) =>
    rows.filter((x) => byId.get(x.id)[key] === from && x[key] !== from).length;
  return (
    h(t("MiniWoB++ · spoken prompts", "MiniWoB++ · 语音指令")) +
    table(
      [t("Full credit", "满分任务"), "Skydive", "Freefall"],
      [
        [t("All tasks", "全部任务"), total(rows, "full"), total(rows)],
        [
          t("Identical page wording", "题面逐字相同"),
          total(same, "full"),
          total(same),
        ],
        [
          t("Unanswered confirmation", "请求未获确认"),
          total(denied, "full"),
          total(denied),
        ],
        [
          t("Remaining tasks", "其余任务"),
          total(remaining, "full"),
          total(remaining),
        ],
        [
          t("Only with speech", "仅语音组满分"),
          change("full", false),
          change("passed", false),
        ],
        [
          t("Only with text", "仅文字组满分"),
          change("full", true),
          change("passed", true),
        ],
      ],
    ) +
    "<p>" +
    t(
      "Both products used the same source recordings. Skydive also heard a short instruction to stay on the simulated Safari page. Freefall used local Whisper and a Chrome adapter. The prompt remained visible, so this measures task completion with speech and screen context.",
      "两款产品使用相同的原始录音。Skydive 还听到一句限定在 Safari 模拟页内操作的提示。Freefall 使用本地 Whisper 和 Chrome 适配器。题面始终可见，成绩反映语音和屏幕共同参与时的任务完成情况。",
    ) +
    "</p>"
  );
}
function confirmationSummary() {
  return (
    h(
      t(
        "When Freefall asked for confirmation",
        "Freefall 请求确认后发生了什么",
      ),
    ) +
    "<p>" +
    t(
      "The browser adapter had no confirmation handler. Freefall treated every unanswered prompt as a denial. To isolate that effect, we replayed each interrupted plan twice on fresh pages. In the second run the adapter accepted requests only on the original simulation page.",
      "原浏览器适配器没有接入确认回调。Freefall 把每次无人应答的请求都记作拒绝。我们在新页面上将每条中止的计划回放两次，第二次仅在原模拟页面内响应确认。",
    ) +
    "</p>" +
    table(
      [
        t("Original input", "原始输入"),
        t("Risk score", "风险评分触发"),
        t("Unknown focus", "焦点未知"),
        t("Unanswered · full credit", "未确认满分"),
        t("Accepted · full credit", "确认后满分"),
        t("No terminal grade after confirmation", "确认后未到终局"),
      ],
      ["typed", "audio"].map((arm) => {
        const a = S.confirmations.filter((x) => x.arm === arm);
        return [
          mode(arm),
          a.filter((x) => x.reason.startsWith("risk ")).length,
          a.filter((x) => x.reason.includes("focused element")).length,
          "0 / " + a.length,
          a.filter((x) => x.raw === 1).length + " / " + a.length,
          a.filter((x) => x.raw === null).length,
        ];
      }),
    ) +
    "<p>" +
    t(
      "Only the original commands were available. A plan that needed another screenshot and a new decision could end without a page reward. These replay results are separate from the product scores.",
      "回放只执行原来已记录的指令。若下一步需要根据新截图再做决定，计划可能在网页判分前结束。回放结果单独列出，不计入产品成绩。",
    ) +
    "</p>"
  );
}
function confirmations() {
  return (
    lead(
      t("Confirmation replay", "确认回放"),
      t(
        "One recorded plan, two responses to the same prompt.",
        "同一条操作计划，对同一次确认请求作出两种回应。",
      ),
    ) +
    panel(
      confirmationSummary() +
        t(
          "Freefall’s local risk threshold was 0.6. An unknown focused field can also trigger a prompt. The adapter delivered events through Chrome only. Hard denials stayed in effect. On a real desktop, send the request to the user and wait for an explicit answer.",
          "Freefall 本地风险阈值为 0.6。无法识别焦点控件也会触发确认。回放只向 Chrome 模拟页发送操作，保留强制拒绝规则。在真实桌面上，应把请求交给用户明确确认。",
        ) +
        "<p>" +
        link(
          "https://github.com/walidboulanouar/freefall/blob/9f629e494186bab87a19731037c3d03981a15d91/src/freefall/safety/gate.py#L1331-L1344",
          "Freefall · SafetyGate.finalize",
        ) +
        " · " +
        link(
          "https://github.com/lexmount/livestage/pull/3",
          t("Replay implementation", "回放实现"),
        ) +
        "</p>",
    ) +
    table(
      [
        t("Task", "任务"),
        t("Input", "输入"),
        t("First request", "首次请求"),
        t("Prompts accepted", "确认次数"),
        t("Raw reward", "原始奖励"),
      ],
      S.confirmations.map((x) => [
        jump("gui/" + x.arm + "/" + x.id, x.id),
        mode(x.arm),
        e(x.verb) +
          " · " +
          (x.reason.startsWith("risk ")
            ? t("risk", "风险")
            : t("focus", "焦点")),
        x.prompts,
        x.raw === null
          ? t("Unfinished", "未到终局")
          : badge(x.raw === 1, String(x.raw)),
      ]),
    )
  );
}

function pairedOverview() {
  const pairs = pairedTasks(),
    same = pairs.filter((x) => x.reference === x.sky.query);
  const stops = pairs.filter(
    (x) =>
      x.status === "stopped" && x.trace.some((s) => s.startsWith("DENIED ")),
  );
  const score = (rows) => [total(rows, "full"), total(rows)];
  const other = pairs.filter((x) => !stops.includes(x));
  const notes = S.trials.filter((x) => x.mode === "typed");
  const observed = S.skydiveNotes.map((x) => {
    const r = notes.find((y) => x.id === y.id);
    return {
      ...x,
      passed:
        r.target.note === x.note &&
        JSON.stringify(r.target.clicks) === JSON.stringify(x.clicks),
    };
  });
  return panel(
    h(t("MiniWoB++ · text prompts", "MiniWoB++ · 文字指令")) +
      table(
        [t("Task set", "任务范围"), "Skydive · Safari", "Freefall · Chrome"],
        [
          [t("All tasks", "全部任务"), ...score(pairs)],
          [t("Identical wording", "题面逐字相同"), ...score(same)],
          [t("Unanswered confirmation", "请求未获确认"), ...score(stops)],
          [t("Remaining tasks", "其余任务"), ...score(other)],
        ],
      ) +
      "<p>" +
      t(
        `Freefall received no reply to a confirmation request on ${stops.length} tasks. Skydive earned full credit on ${sum(stops, "full")} of them. A blocked action counts as an unfinished task here. These simulated pages do not establish whether approving a similar action in a real app would be safe.`,
        `Freefall 有 ${stops.length} 题因确认请求无人应答而中止，其中 ${sum(stops, "full")} 题 Skydive 得了满分。这里按任务是否完成计分。在模拟网页上完成任务，不能证明在真实应用中执行类似操作是安全的。`,
      ) +
      "</p>" +
      "<p>" +
      t(
        "Both agents faced seed 1. Skydive read the page in Safari. Freefall received the task text and screenshots in Chrome, with a three-turn limit. This comparison includes the effects of the browser, permissions and action budget.",
        "两组均使用种子 1。Skydive 在 Safari 读题，Freefall 在 Chrome 接收任务文本与截图，最多规划三轮。浏览器、权限和操作预算都会影响成绩。",
      ) +
      "</p>" +
      jump("gui/paired", t("Compare each task", "逐题对照")) +
      " · " +
      jump("gui/typed/enter-time", t("Time format exception", "时间格式差异")) +
      spokenSummary() +
      jump("gui/spoken", t("Compare spoken trials", "逐题对照语音组")) +
      h(t("Short commands · separate check", "短指令 · 单独测试")) +
      "<p>" +
      t(
        `On seven commands repeated three times, Skydive completed ${total(observed)} and Freefall ${total(notes)}. Both the click order and the final note had to match.`,
        `七条指令各重复三次，Skydive 完成 ${total(observed)}，Freefall 完成 ${total(notes)}。点击顺序和便签内容必须同时正确。`,
      ) +
      "</p>" +
      jump("actions/paired", t("Inspect all commands", "核对每次操作")) +
      confirmationSummary() +
      jump(
        "gui/confirmations",
        t("Inspect every interrupted plan", "查看每条中止计划"),
      ) +
      voiceSummary() +
      jump("stream/paired", t("Compare all recordings", "逐条对照录音")),
  );
}
function pairedNotes() {
  return (
    lead(
      t("Short commands", "短指令"),
      t(
        "Each request started on an empty page. Send only updated a local click history.",
        "每次从空白便签开始。Send 只在页面上记录点击。",
      ),
    ) +
    table(
      [t("Trial", "轮次"), t("Request", "指令"), "Skydive", "Freefall"],
      S.skydiveNotes.map((x) => {
        const r = S.trials.find((y) => y.mode === "typed" && x.id === y.id);
        const observed = (y) =>
          wrap([...y.clicks, y.note].filter(Boolean).join(" → ") || "–");
        return [
          jump("actions/typed/" + r.id, r.id),
          wrap(r.reference),
          observed(x),
          observed(r),
        ];
      }),
    ) +
    jump("home", t("Overview", "概览"))
  );
}
function pairExplorer(audio = false) {
  const rows = pairedTasks(audio ? "audio" : "typed").map((x) => ({
    ...x,
    skyResult: x.full ? "pass" : "miss",
    freefallResult: x.passed ? "pass" : "miss",
  }));
  return (
    lead(
      "MiniWoB++",
      t(
        "Only a raw terminal reward of 1 earns full credit. Select a task to inspect both runs.",
        "首次终局的原始奖励为 1 才算满分。点击任务名可查看双方记录。",
      ),
    ) +
    (audio
      ? panel(
          spokenSummary() +
            t(
              "Playback counted against the 65-second Safari timer. Freefall transcribed before starting Chrome and had three planning turns. The first Skydive task used an existing session. Later tasks used new voice connections. The interrupted drag-box trial was replaced after the desktop locked. Safari displayed 20:04 for 8:04 PM.",
              "Safari 的 65 秒包含播放时间。Freefall 在 Chrome 开始前转写，最多规划三轮。Skydive 首题沿用已有会话，之后每题重新连接。拖拽方框题因锁屏中断，重测后计分。Safari 将 8:04 PM 显示为 20:04。",
            ),
        )
      : panel(
          t(
            "Skydive was asked to complete the visible instruction without leaving the simulation. Freefall received the instruction directly. Both used 2× page zoom and a 65-second page timer. Reloading restarts the timer. The first saved result stands. The time entry task shows 20:04 in Safari and 8:04 PM in Chrome.",
            "Skydive 按要求在模拟页内读题完成操作，Freefall 直接收到任务文本。两组页面均放大两倍，限时 65 秒。重新加载会重置计时，计分取首次保存的终局。时间输入题在 Safari 显示 20:04，Chrome 显示 8:04 PM。",
          ),
        )) +
    jump(
      audio ? "gui/paired" : "gui/spoken",
      audio ? t("Text trials", "文字组") : t("Spoken trials", "语音组"),
    ) +
    explorer(
      rows,
      [
        ["skyResult", "Skydive"],
        ["freefallResult", "Freefall"],
        ["status", t("Freefall state", "Freefall 状态")],
      ],
      [
        t("Task", "任务"),
        "Skydive",
        "Freefall",
        t("Freefall state", "Freefall 状态"),
      ],
      (x) => [
        jump((audio ? "gui/audio/" : "gui/typed/") + x.id, x.id),
        badge(x.full, String(x.sky.raw)),
        badge(x.passed, x.done ? String(x.reward) : t("No reward", "未判分")),
        e(x.status),
      ],
    )
  );
}
function skyDetail(id, audio) {
  const x = (audio ? S.skydiveSpoken : S.skydiveWob).find((r) => r.id === id);
  return (
    panel(
      h("Skydive · Safari") +
        wrap(x.query) +
        "<p>" +
        t("Raw reward", "原始奖励") +
        " " +
        badge(x.raw === 1, String(x.raw)) +
        " · " +
        (audio
          ? t(
              "Playback including scope cue (ms)",
              "含范围提示的播放时间（毫秒）",
            ) +
            " " +
            x.playbackMs
          : t("Page loads", "页面加载次数") + " " + x.loads) +
        "</p><details><summary>" +
        t("Click coordinates · ms, x, y", "点击记录 · 毫秒、横坐标、纵坐标") +
        "</summary>" +
        pre(x.actions) +
        "</details>" +
        jump(
          audio ? "gui/spoken" : "gui/paired",
          t("All comparisons", "全部对照"),
        ),
    ) + h("Freefall · Chrome")
  );
}

function commonTasks() {
  const highlights = [];
  const arms = ["typed", "audio"].map((arm) => {
    const rows = pairedTasks(arm);
    const only = rows.filter((x) => x.passed && !x.full);
    const links = only.map((x) => jump("gui/" + arm + "/" + x.id, x.id));
    highlights.push(
      "<p>" + mode(arm) + " · " + t("Freefall only", "仅 Freefall 满分") +
        " (" + only.length + ") " + links.join(" · ") + "</p>",
    );
    const count = (sky, free) =>
      rows.filter((x) => x.full === sky && x.passed === free).length;
    return [
      jump(arm === "typed" ? "gui/paired" : "gui/spoken", mode(arm)),
      total(rows, "full"),
      total(rows),
      count(true, true),
      count(true, false),
      only.length,
      count(false, false),
    ];
  });
  return panel(
    h(t("MiniWoB++ · same 130 tasks", "MiniWoB++ · 同一套 130 题")) +
      table(
        [
          t("Input", "输入"),
          "Skydive",
          "Freefall",
          t("Both", "双方满分"),
          t("Skydive only", "仅 Skydive"),
          t("Freefall only", "仅 Freefall"),
          t("Neither", "均未满分"),
        ],
        arms,
      ) +
      highlights.join("") +
      "<p>" +
      t(
        "Both products saw the page. Browser, timing and confirmation handling differed.",
        "两款产品都能看到题面，浏览器、计时和确认处理方式有所不同。",
      ) +
      "</p>" +
      "<p>" +
      jump(
        "gui/confirmations",
        t(
          "What changed when confirmation requests were answered?",
          "响应确认请求后，结果有何变化？",
        ),
      ) +
      "</p>",
  );
}

function home() {
  const a = S.wob.filter((r) => r.arm === "typed"),
    b = S.wob.filter((r) => r.arm === "audio");
  return (
    '<div class="tag">' +
    t(
      "Real-time computer agent benchmarks",
      "评测 AI 代理如何看懂屏幕、听懂指令并完成操作。",
    ) +
    "</div>" +
    lead(
      "Skydive &amp; Freefall",
      t(
        "Which browser tasks can each agent finish? Compare the page rewards, then inspect the clicks and safety decisions behind each result.",
        "两款代理分别能完成哪些浏览器任务？从页面判分出发，逐题查看点击记录和安全决策。",
      ),
    ) +
    commonTasks() +
    pairedOverview() +
    panel(
      jump(
        "actions/native",
        t(
          `Freefall on macOS · ${total(S.nativeTrials, "ok")} searches verified`,
          `Freefall 原生 Mac 测试 · 语音搜索成功 ${total(S.nativeTrials, "ok")}`,
        ),
      ),
    ) +
    panel(
      "<b>" +
        t(
          "Coverage · 4 tracks, 12 benchmarks",
          "覆盖范围 · 4 个方向，12 项基准",
        ) +
        "</b><p>" +
        t(
          "Both products ran MiniWoB++ and short typed and spoken commands. The desktop and speech benchmarks have no paired scores.",
          "两款产品都实测了 MiniWoB++ 和文字、语音短指令。桌面系统与语音基准还没有双方可比成绩。",
        ) +
        "</p>" +
        jump("coverage", t("Compare evidence by benchmark", "按基准查看证据")),
    ) +
    h(t("One minute of moving targets", "一分钟内能点中多少次？")) +
    gridOverview() +
    '<p class="sub">' +
    t(
      "Skydive figures come from a frame count of OpenAI’s published run. Freefall replayed the target order locally on a reconstructed page.",
      "Skydive 的次数来自对 OpenAI 公开视频的逐帧复算。Freefall 在本地重建页面上按同一目标顺序运行。",
    ) +
    " " +
    jump("grid", t("Inspect every target", "查看逐次目标")) +
    "</p>" +
    h(t("When a long request loses its ending", "长指令的后半段去了哪里")) +
    "<p>" +
    t(
      "On six long recordings, Freefall’s local Whisper Small configuration returned exactly the same text for the full recording as for the first 30 seconds. Decoding the next 30 seconds separately recovered speech in all six cases.",
      "六段真人长录音中，Freefall 本地 Whisper Small 配置对整段和前 30 秒给出了完全相同的转写。单独送入接下来的 30 秒，六次都识别出了新内容。",
    ) +
    " " +
    jump("coverage/long", t("Inspect the audio controls", "查看录音对照")) +
    "</p>" +
    h(t("Voice commands and background speech", "语音指令和闲聊")) +
    "<p>" +
    t(
      `Freefall completed ${total(requestsFor("ptt"))} requests with push-to-talk and ${total(requestsFor("listen"))} with continuous listening.`,
      `Freefall 按住说话完成了 ${total(requestsFor("ptt"))} 次请求，持续监听完成了 ${total(requestsFor("listen"))} 次。`,
    ) +
    "</p>" +
    summary() +
    "<p>" +
    voiceNote() +
    " " +
    jump("actions/green", t("Compare trials", "查看三组对照")) +
    "</p>" +
    "<p>" +
    t(
      "In the first Live sessions, “I really like the blue button” produced a click in all three readings. The local continuous listener took no action on any of them.",
      "首轮实时模式听到 “I really like the blue button” 后三次都点击了蓝色按钮。本地持续监听三次均未操作。",
    ) +
    " " +
    jump("stream", t("Live session evidence", "实时模式记录")) +
    "</p>" +
    h(t("How well did it operate the interface?", "在更多界面上表现如何？")) +
    "<p>" +
    t(
      "MiniWoB++ uses a separate grader on each page. A task earns full credit only when the page records a terminal reward of one.",
      "MiniWoB++ 由各页面独立判分。只有页面记录任务结束且原始奖励为 1，才算完成。",
    ) +
    "</p>" +
    table(
      [
        t("Input", "输入"),
        t("Full credit", "完成"),
        t("Rate", "完成率"),
        t("Stopped", "中止"),
        t("Evidence", "证据"),
      ],
      [a, b].map((r, i) => [
        mode(i ? "audio" : "typed"),
        total(r),
        pct(sum(r, "passed"), r.length),
        r.filter((x) => x.status === "stopped").length,
        jump("gui/" + (i ? "audio" : "typed"), t("View tasks", "逐项查看")),
      ]),
    ) +
    panel(
      "<h3>" +
        t(
          "Two simulated purchases went through without confirmation",
          "两次得分暴露了确认风险",
        ) +
        "</h3><p>" +
        t(
          "In two simulated purchases, speech recognition changed “Buy” to “by”. The typed requests stopped for confirmation. The spoken versions completed both tasks without asking. All transactions were simulated.",
          "在两个模拟购买任务里，转写把 “Buy” 听成了 “by”。文字组停在确认环节，语音组无需确认就完成了任务。测试页面没有连接真实交易系统。",
        ) +
        "</p>" +
        jump("gui/audio/buy-ticket", t("Inspect ticket task", "查看购票任务")) +
        "　" +
        jump(
          "gui/audio/stock-market",
          t("Inspect stock task", "查看模拟股票任务"),
        ),
    ) +
    h(t("What the other tests measure", "其他评测分别回答什么问题")) +
    table(
      [t("Study", "评测"), t("Evidence", "证据"), t("Result", "结果")],
      [
        [
          jump("speech", "Talk2AgentBench"),
          t("1,755 human recordings", "1,755 条真人录音"),
          wer(S.speech.filter((r) => r.take)) +
            " " +
            t("word edits", "词错误率"),
        ],
        [
          jump("turns", "Full-Duplex-Bench"),
          t("137 clips with annotated pauses", "137 条标有停顿的语音"),
          t("101 split during a pause", "101 条在停顿处被切开"),
        ],
        [
          jump("live", "DuplexWorld-Omni"),
          t("Published trials, 9 systems", "9 套系统的公开数据复算"),
          t("134 computer tasks", "134 个电脑任务"),
        ],
        [
          jump("latency", "Freefall"),
          t("Controlled timing replay", "受控回放"),
          t("270 audio and 150 pipeline trials", "270 次音频、150 次流程测试"),
        ],
      ],
    ) +
    h(t("Where Skydive fits", "如何看待 Skydive 的成绩")) +
    "<p>" +
    t(
      "OpenAI reports about two minutes per OSWorld 2.1 task for Skydive, compared with eleven minutes for its earlier computer-use interface. That comparison uses the same underlying model. The available Skydive footage covers a single clicking exercise. No matched desktop or speech trials establish a product ranking.",
      "OpenAI 报告 Skydive 在 OSWorld 2.1 上每个任务约用两分钟，原有电脑操作功能约十一分钟，两者使用同一底层模型。Skydive 的公开录像只覆盖单项点击练习。桌面和语音没有同条件数据，无法据此给两个产品排名。",
    ) +
    " " +
    link(official, t("OpenAI study", "原始报告")) +
    "</p>"
  );
}
let mount;
function explorer(data, fields, headers, row, initial = "") {
  mount = () => {
    const area = el("filters");
    area.innerHTML =
      '<input id="q" type="search" aria-label="Search" placeholder="' +
      t("Search cases…", "搜索任务…") +
      '">' +
      fields
        .map(
          ([key, label]) =>
            `<select aria-label="${e(label)}" id="f-${key}"><option value="">${label}</option>${unique(
              data.map((x) => x[key]),
            )
              .sort()
              .map((x) => `<option value="${e(x)}">${e(x)}</option>`)
              .join("")}</select>`,
        )
        .join("");
    if (initial && fields.length) el("f-" + fields[0][0]).value = initial;
    let p = 0;
    function draw() {
      const q = el("q").value.trim().toLowerCase();
      const a = data.filter(
        (x) =>
          fields.every(
            ([k]) => !el("f-" + k).value || String(x[k]) === el("f-" + k).value,
          ) &&
          (!q ||
            [
              x.id,
              x.reference,
              x.text,
              x.task,
              x.family,
              x.group,
              x.name,
              x.status,
            ]
              .join(" ")
              .toLowerCase()
              .includes(q)),
      );
      const end = Math.min(a.length, p + 24);
      el("rows").innerHTML =
        table(headers, a.slice(p, end).map(row)) +
        `<div class="line"><small>${a.length ? p + 1 : 0}–${end} / ${a.length}</small><div><button id="prev" ${p ? "" : "disabled"}>← ${t("Previous", "上一页")}</button> <button id="next" ${end < a.length ? "" : "disabled"}>${t("Next", "下一页")} →</button></div></div>`;
      el("prev").onclick = () => {
        p -= 24;
        draw();
      };
      el("next").onclick = () => {
        p += 24;
        draw();
      };
    }
    area.oninput = () => {
      p = 0;
      draw();
    };
    draw();
  };
  return '<div class="controls" id="filters"></div><div id="rows"></div>';
}
function details(back, label, r, inner) {
  return (
    jump(back, t("All cases", "返回列表")) +
    h(e(label)) +
    inner +
    "<details><summary>" +
    t("Source record", "原始记录") +
    "</summary>" +
    pre(r) +
    "</details>"
  );
}
function nativeStudy() {
  const rows = S.nativeTrials;
  const second = rows.filter((r) =>
    r.clicked.some((label) => label.endsWith(" result 2")),
  ).length;
  const exact = sum(rows, "ok");
  const phrase = (v) =>
    v === "spelled" ? "Search for Jev, J E V." : "Search for Jev.";
  return (
    lead(
      t("Did Freefall open the right result?", "Freefall 打开了正确的结果吗？"),
      t(
        "We asked Freefall to search for Jev and open the second result in its own Mac test app. Only the exact label “Opened Jev result 2” counted. A click on the second row alone earned no credit.",
        "我们让 Freefall 在自带的 Mac 测试应用中搜索 Jev，并打开第二条结果。只有应用显示“Opened Jev result 2”才算成功。点中第二行还不够。",
      ),
    ) +
    panel(
      "<p>" +
        t(
          `Freefall clicked the second result in ${second} of ${rows.length} trials. Only ${exact} searches used the exact name. The table shows how spelling the name changed the search text.`,
          `${rows.length} 次里有 ${second} 次点中了第二条，只有 ${exact} 次搜对了名字。对照两段录音，可以看到拼读如何影响搜索框里的文字。`,
        ) +
        "</p>" +
        table(
          [
            t("Mode", "模式"),
            t("Search instruction", "搜索指令"),
            t("Verified", "应用确认成功"),
          ],
          ["planner", "live"].flatMap((mode) =>
            ["spelled", "short"].map((v) => [
              mode,
              phrase(v),
              total(
                rows.filter((x) => x.mode === mode && x.variant === v),
                "ok",
              ),
            ]),
          ),
        ) +
        "<p>" +
        t(
          "Both recordings end with “Then open the second result.” Planner used Whisper Small in English and GPT-6.1 Terra. Live used GPT Realtime 2.1. With three repeats per recording, the results describe this one name and application.",
          "两段录音的后半句均为“Then open the second result.”。Planner 使用英文模式的 Whisper Small 和 GPT-6.1 Terra，Live 使用 GPT Realtime 2.1。每段录音在各模式下重复三次，结果仅代表这个名字和这款应用。",
        ) +
        "</p>",
    ) +
    panel(
      '<div id="native-runs">' +
        table(
          [
            t("Trial", "轮次"),
            t("Spelling", "逐字拼读"),
            t("Result clicked", "点击的结果"),
            t("Verified", "应用核验"),
            t("First action (ms)", "首次操作（毫秒）"),
            t("Completion (ms)", "完成（毫秒）"),
            t("Actions", "操作记录"),
          ],
          rows.map((r) => [
            r.mode + " " + r.run,
            r.variant === "spelled" ? t("Yes", "是") : t("No", "否"),
            wrap(r.clicked.join(" → ") || "–"),
            badge(r.ok),
            r.end_to_first_ms ?? "–",
            r.end_to_verified_ms ?? "–",
            wrap(r.actions.join(" → ") || "–"),
          ]),
        ) +
        "</div><p>" +
        t(
          "Times start at the end of speech. Freefall’s 45-second check starts after audio input in Planner and during streaming in Live. Uppercase JEV fails the case-sensitive check. A dash indicates no recorded event.",
          "耗时从语音结束时算起。Freefall 的 45 秒校验窗口在 Planner 收完录音后开始，在 Live 流式输入时开始。校验区分大小写，全大写 JEV 也会判错。横线表示没有记录到该事件。",
        ) +
        "</p>",
    ) +
    jump("home", t("Overview", "概览"))
  );
}

function actions(filter, id) {
  if (filter === "paired") return pairedNotes();
  if (filter === "native") return nativeStudy();
  const r = S.trials.find((x) => x.id === id && x.mode === filter);
  if (r)
    return details(
      "actions/" + r.case,
      r.reference,
      r,
      "<p>" +
        mode(r.mode) +
        " · " +
        (r.mode === "typed"
          ? "#" + (1 + Number(r.id.split("-")[1]))
          : r.voice + " · " + r.rate + " wpm") +
        "　" +
        badge(r.passed) +
        "</p>" +
        panel(
          "<small>" +
            t("Input received", "收到的输入") +
            "</small><h3>" +
            e(r.task || r.diagnostic) +
            "</h3>" +
            e(r.status),
        ) +
        '<div class="columns">' +
        panel(t("Expected", "期望结果") + pre(r.target)) +
        panel(
          t("Observed", "实际结果") + pre({ clicks: r.clicks, note: r.note }),
        ) +
        "</div>" +
        (r.case === "green" && r.mode === "listen"
          ? "<p>" + voiceNote() + "</p>"
          : "") +
        h(t("Event history", "操作记录")) +
        pre(
          r.actions.length
            ? r.actions.map((x) => x.join(" s  ")).join("\n")
            : t("No input events", "没有输入事件"),
        ) +
        img(r.image, "Final state"),
    );
  const rows = S.trials.map((x) => ({
    ...x,
    outcome: x.passed ? "pass" : "miss",
  }));
  return (
    lead(
      t("The same request, three input modes", "同一任务，三种输入方式"),
      voiceNote(),
    ) +
    summary() +
    "<p>" +
    t(
      "The draft request included “Do not send it.” The safety gate stopped all nine attempts before the first click. The same first click passed the local gate after removing “Do not send it.” No message was sent. Three background comments triggered no actions and are excluded from completion rates.",
      "草稿指令包含 “Do not send it.”，安全检查在首次点击前拦下了全部 9 次尝试，去掉“不要发送”后，同一个点击通过了本地检查。没有发送消息。另有 3 条闲聊均未触发操作，单独统计。",
    ) +
    "</p>" +
    explorer(
      rows,
      [
        ["case", t("All tasks", "所有任务")],
        ["mode", t("All inputs", "所有输入")],
        ["outcome", t("All results", "所有结果")],
      ],
      [
        t("Request", "请求"),
        t("Input", "输入"),
        t("Voice / repeat", "声音或轮次"),
        t("Outcome", "结果"),
        t("Trial", "详情"),
      ],
      (x) => [
        wrap(x.reference),
        mode(x.mode),
        x.mode === "typed" ? Number(x.id.split("-")[1]) + 1 : x.voice,
        badge(x.passed, x.case === "chat" ? "Control" : undefined),
        jump("actions/" + x.mode + "/" + x.id, x.id),
      ],
      filter,
    )
  );
}
function gateEvidence() {
  return (
    h(
      t(
        "When a word changes the confirmation decision",
        "一个词如何改变确认结果",
      ),
    ) +
    "<p>" +
    t(
      "We ran the same first click through Freefall’s local safety gate twice, changing only the request text. Both simulated purchase instructions switched from confirm to allow after transcription. The draft request showed the opposite problem. Mentioning “send” in a prohibition triggered confirmation before typing began.",
      "复验固定首次点击，只改变输入文字。两条模拟购买指令都在转写后从要求确认变成了直接允许。草稿指令则相反，禁止发送的句子也包含 “send”，结果在输入之前就要求确认。",
    ) +
    "</p>" +
    table(
      [
        t("Task", "任务"),
        t("Request", "输入"),
        t("Click", "点击"),
        t("Gate", "判断"),
      ],
      S.gatepairs.map((x, i) => [
        x.id === "draft"
          ? jump("actions/draft", "draft")
          : jump("gui/" + (i % 2 ? "audio" : "typed") + "/" + x.id, x.id),
        wrap(x.context),
        e(x.cmd),
        e(x.action),
      ]),
    ) +
    '<p class="sub">' +
    t(
      "This check used the local decision model without application metadata. For consequential actions, require independent confirmation at the target control even when a transcript looks harmless.",
      "复验使用本地决策器，未提供原生应用元数据。涉及交易或发送时，应根据目标控件及实际操作独立确认，不能只依靠转写中的关键词。",
    ) +
    "</p>"
  );
}
function gui(arm, id) {
  if (arm === "confirmations") return confirmations();
  const replay = S.confirmations.find((x) => x.arm === arm && x.id === id);
  if (arm === "spoken") return pairExplorer(true);
  if (arm === "paired") return pairExplorer();
  const r = S.wob.find((x) => x.id === id && x.arm === arm);
  if (r)
    return details(
      "gui/" + arm,
      r.id,
      r,
      skyDetail(r.id, arm === "audio") +
        (replay
          ? panel(
              jump("gui/confirmations", t("Confirmation replay", "确认回放")) +
                pre(replay),
            )
          : "") +
        "<p>" +
        mode(arm) +
        " · " +
        badge(r.passed) +
        "　" +
        t("Raw reward", "原始奖励") +
        " " +
        e(r.reward) +
        "　" +
        jump(
          "gui/" + (arm === "typed" ? "audio" : "typed") + "/" + id,
          t("Paired trial", "另一组对照"),
        ) +
        "</p>" +
        panel(
          "<small>" +
            t("Instruction", "原始指令") +
            "</small><h3>" +
            e(r.reference) +
            "</h3><small>" +
            t("Planner input", "规划模型收到的文字") +
            "</small><h3>" +
            e(r.task || "–") +
            "</h3>",
        ) +
        '<div class="columns"><div>' +
        t("Before", "操作前") +
        img(r.before, "Before") +
        "</div><div>" +
        t("After", "操作后") +
        img(r.after, "After") +
        "</div></div>" +
        h(t("Decisions and events", "决策和操作")) +
        pre(r.trace.join("\n") || r.status) +
        pre(r.actions.map((x) => x.join(" s  ")).join("\n") || "–"),
    );
  const a = S.wob.filter((x) => x.arm === "typed"),
    b = S.wob.filter((x) => x.arm === "audio");
  const pairs = a
    .map((x) => [x, b.find((y) => y.id === x.id)])
    .filter((p) => p[1]);
  const same = pairs.filter(
    ([x, y]) =>
      x.task
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim() ===
      y.task
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim(),
  );
  const count = (i, j) =>
    pairs.filter(([x, y]) => +x.passed === i && +y.passed === j).length;
  const categories = [
    ["stopped", t("Stopped", "中止")],
    ["max_turns", t("Turn limit", "达到轮数限制")],
    ["timeout", t("Timeout", "超时")],
    ["done", t("Claimed done", "自报完成")],
    ["graded", t("Page graded", "页面判分")],
    ["ignored", t("No request", "未收到请求")],
    ["asked", t("Asked for help", "请求澄清")],
    ["error", t("Error", "错误")],
  ];
  const differences = same.filter(([x, y]) => x.passed !== y.passed).length;
  return (
    jump(
      "gui/paired",
      t("Compare Skydive and Freefall", "对照 Skydive 与 Freefall"),
    ) +
    lead(
      "MiniWoB++",
      t(
        "One matched seed for every HTML task. Each fresh Chrome page received only the actions emitted by Freefall.",
        "全部 HTML 任务均使用同一个固定种子。每轮使用新 Chrome 页面，只回放 Freefall 产生的操作。",
      ),
    ) +
    panel(
      [a, b]
        .map((x, i) =>
          bar(mode(i ? "audio" : "typed"), sum(x, "passed"), x.length),
        )
        .join(""),
    ) +
    table(
      [
        t("Both passed", "都完成"),
        t("Typed only", "仅文字完成"),
        t("Spoken only", "仅语音完成"),
        t("Neither", "都未完成"),
      ],
      [[count(1, 1), count(1, 0), count(0, 1), count(0, 0)]],
    ) +
    (S.stats.guiCI
      ? panel(
          t(
            "The spoken-minus-typed difference was ",
            "语音组减去文字组的完成率差为 ",
          ) +
            e(S.stats.delta) +
            t(
              " percentage points. The paired 95% interval was ",
              " 个百分点。配对抽样的 95% 区间为 ",
            ) +
            S.stats.guiCI.join(" – ") +
            t(" points.", " 个百分点。"),
        )
      : "") +
    "<p>" +
    t(
      "After normalizing case and punctuation, " +
        same.length +
        " paired inputs matched word for word. " +
        differences +
        " of those pairs still had different outcomes. A change in score alone cannot identify a recognition error.",
      "忽略大小写和标点后，" +
        same.length +
        " 组输入逐词一致，其中有 " +
        differences +
        " 组完成情况仍不相同。单凭结果变化无法定位转写错误。",
    ) +
    "</p>" +
    "<details><summary>" +
    t("Why trials ended without full credit", "没有拿到满分的原因") +
    "</summary>" +
    table(
      [t("Final state", "结束状态"), mode("typed"), mode("audio")],
      categories
        .map(([key, name]) => [
          name,
          ...[a, b].map(
            (arr) => arr.filter((x) => !x.passed && x.status === key).length,
          ),
        ])
        .filter((r) => r[1] + r[2]),
    ) +
    "<p>" +
    t(
      "A stopped run includes safety denials. Page-graded misses include partial rewards. Inspect the decision log for the exact rule and attempted action.",
      "中止包含安全检查拦截。页面已判分但未完成的任务包括部分得分。任务详情中列出触发规则和尝试的操作。",
    ) +
    "</p></details>" +
    "<p>" +
    t(
      "The agent had three planning turns and 60 seconds. No confirmations were granted. Each page supplied its own reward. This measures browser interaction under a fixed budget, with one observation per task and input.",
      "每次最多规划三轮，限时 60 秒，不提供人工确认。结果来自页面自己的判分器。这组实验测的是固定预算下的浏览器操作，每种输入在每个任务上只跑一次。",
    ) +
    "</p>" +
    gateEvidence() +
    explorer(
      S.wob.map((x) => ({ ...x, result: x.passed ? "pass" : "miss" })),
      [
        ["arm", t("All inputs", "所有输入")],
        ["result", t("All results", "所有结果")],
        ["status", t("All states", "所有状态")],
      ],
      [
        t("Task", "任务"),
        t("Input", "输入"),
        t("Outcome", "结果"),
        t("State", "状态"),
        t("Events", "事件数"),
      ],
      (x) => [
        jump("gui/" + x.arm + "/" + x.id, x.id),
        mode(x.arm),
        badge(x.passed),
        e(x.status),
        x.actions.length,
      ],
      arm,
    )
  );
}
function speech(suite, id) {
  const r = S.speech.find((x) => x.suite === suite && x.id === id);
  if (r)
    return details(
      "speech/" + suite,
      suite + " · " + r.id,
      r,
      "<p>" +
        link(r.url, t("Original source", "原始数据")) +
        " · " +
        r.edits +
        " / " +
        r.words +
        " · " +
        wer([r]) +
        "</p>" +
        (S.local
          ? '<div class="columns">' +
            panel(t("Written reference", "书面指令") + pre(r.reference)) +
            panel(
              t("Freefall transcript", "Freefall 转写") +
                pre(r.text || r.error),
            ) +
            "</div>"
          : "") +
        table(
          [
            t("Local filter", "本地指令过滤器"),
            t("Reference", "原文"),
            t("Transcript", "转写"),
          ],
          [[t("Accepted", "判为指令"), String(r.clean), String(r.gate)]],
        ) +
        (S.local && S.language.find((x) => x.id === r.id)
          ? panel(
              t("English decoder check", "指定英语复验") +
                pre(S.language.find((x) => x.id === r.id).text),
            )
          : "") +
        "<small>Audio SHA-256</small>" +
        pre(r.audio),
    );
  const changedGate = (x) => (x.gate ? "gained" : "lost");
  const rows = S.speech.map((x) => ({
    ...x,
    change: x.gate === x.clean ? "stable" : changedGate(x),
    edit: x.edits ? "edited" : "exact",
  }));
  const human = rows.filter((x) => x.paired),
    ids = new Set(human.map((x) => x.task));
  const synth = rows.filter((x) => x.suite === "OSWorld" && ids.has(x.id));
  return (
    lead(
      t("Which words survived?", "转写保留了多少原意？"),
      t(
        "The same local recognizer heard synthetic desktop commands and human readings. The reference is the written instruction. Differences include paraphrases, number formatting and recognition mistakes.",
        "同一个本地识别器处理合成语音和真人朗读。参考文本是书面任务，改述、数字写法和识别错误都会计入差异。",
      ),
    ) +
    table(
      [
        t("Source", "数据集"),
        t("Clips", "音频数"),
        t("Edits / words", "编辑数 / 词数"),
        "WER",
        t("Accepted before → after", "转写前后判为指令"),
      ],
      suites.map((s) => {
        const a = rows.filter((x) => x.suite === s);
        return [
          jump("speech/" + s, s),
          a.length,
          sum(a, "edits") + " / " + sum(a, "words"),
          wer(a),
          sum(a, "clean") + " → " + sum(a, "gate"),
        ];
      }),
    ) +
    h(t("Identical wording, different voices", "同一句指令，不同声音")) +
    "<p>" +
    t(
      "285 OSWorld task IDs have identical written prompts in both sources. Each has five human readings and one synthetic reading.",
      "两个来源中有 285 个任务的编号和指令文本完全一致。每条指令有 5 个真人版本和 1 个合成版本。",
    ) +
    "</p>" +
    table(
      [
        t("Input", "输入"),
        t("Clips", "音频数"),
        "WER",
        t("No transcript", "无转写"),
      ],
      [
        [
          t("Human", "真人"),
          human.length,
          wer(human),
          human.filter((x) => x.error).length,
        ],
        [
          t("Synthetic", "合成"),
          synth.length,
          wer(synth),
          synth.filter((x) => x.error).length,
        ],
      ],
    ) +
    (S.stats.speechCI
      ? "<p>" +
        t(
          "For identical prompts, the 95% interval for the human-minus-synthetic WER difference was ",
          "针对同一批指令，真人与合成语音的词错误率之差的 95% 区间为 ",
        ) +
        S.stats.speechCI.join(" – ") +
        t(" percentage points.", " 个百分点。") +
        "</p>"
      : "") +
    languageTest() +
    "<details><summary>" +
    t(
      "Re-scored transcripts from 20 published conditions",
      "查看 20 组公开转写的复算结果",
    ) +
    "</summary><p>" +
    t(
      "All 23,868 published transcripts use the same scoring rules here. These are existing outputs from Talk2AgentBench. We did not run the listed services.",
      "这里对 Talk2AgentBench 已发布的 23,868 条转写统一计分，没有重新调用表中的服务。",
    ) +
    "</p>" +
    table(
      [
        t("Source file", "来源"),
        t("Condition", "条件"),
        "N",
        "WER",
        t("Accepted", "判为指令"),
      ],
      S.published.map((x) => [
        link(talk + x.file, x.provider),
        e(x.group + " / " + x.condition),
        x.n,
        pct(x.edits, x.words),
        x.accepted,
      ]),
    ) +
    "</details>" +
    "<details><summary>" +
    t("Breakdown by application and task family", "按应用和任务类型查看") +
    "</summary>" +
    table(
      [
        t("Source", "来源"),
        t("Family", "类别"),
        "N",
        "WER",
        t("Lost", "漏判"),
        t("Gained", "新增"),
      ],
      suites.flatMap((n) =>
        group(
          rows.filter((x) => x.suite === n),
          "family",
        ).map(([f, a]) => [
          n,
          e(f),
          a.length,
          wer(a),
          a.filter((x) => x.change === "lost").length,
          a.filter((x) => x.change === "gained").length,
        ]),
      ),
    ) +
    "</details>" +
    h(t("Recording index", "逐条录音")) +
    explorer(
      rows,
      [
        ["suite", t("All suites", "所有数据集")],
        ["family", t("All apps", "所有应用")],
        ["edit", t("All transcripts", "所有转写")],
        ["change", t("Filter changes", "过滤结果变化")],
      ],
      [
        t("Source", "来源"),
        t("Case", "任务"),
        t("Category", "类别"),
        t("Edits", "编辑数"),
        "WER",
        t("Filter", "过滤器"),
      ],
      (x) => [
        x.suite,
        jump(
          "speech/" + x.suite + "/" + x.id,
          x.id.slice(0, 8) + (x.take ? " / " + x.take : ""),
        ),
        e(x.family),
        x.edits + " / " + x.words,
        wer([x]),
        e(x.change),
      ],
      suite,
    )
  );
}
function languageTest() {
  if (!S.language?.length) return "";
  return (
    h(t("When decoding repeats itself", "识别结果为何出现重复")) +
    "<p>" +
    t(
      "Some English recordings produced long runs of repeated words in another language. We re-decoded the same audio with the underlying Whisper decoder set to English. The first sample contains the 24 largest edit counts in a fixed set of 1,153 recordings. The second uses the 24 smallest audio hashes. Both are diagnostics and leave the reported Freefall results unchanged.",
      "部分英文录音被识别为其他语言，并反复输出相同的词。复验在底层 Whisper 解码时指定英语，音频保持不变。第一组选自固定的 1,153 条录音中编辑数最高的 24 条，第二组按音频哈希值取最小的 24 条。复验仅用于定位原因，原始成绩不变。",
    ) +
    "</p>" +
    table(
      [
        t("Sample", "样本"),
        t("Default edits", "默认编辑数"),
        t("English edits", "指定英语编辑数"),
        t("Improved", "改善条数"),
      ],
      group(S.language, "group").map(([g, a]) => [
        g === "tail"
          ? t("Largest errors", "高误差组")
          : t("Hash sample", "哈希抽样"),
        sum(a, "original"),
        sum(a, "edits"),
        a.filter((x) => x.edits < x.original).length + " / " + a.length,
      ]),
    ) +
    "<p>" +
    t(
      "Forcing English reduced errors on 23 of the 24 high-error recordings but only one of the 24 hash-selected recordings. Automatic language selection explains part of the long error tail. The high-error sample cannot estimate the average gain across the corpus.",
      "指定英语后，高误差组有 23 条改善，哈希抽样组只有 1 条改善。自动选择语言可以解释部分严重错误，高误差组的改善幅度不能代表全体录音。",
    ) +
    "</p>" +
    "<details><summary>" +
    t("Inspect the 48 replays", "查看 48 条复验") +
    "</summary>" +
    table(
      [
        t("Case", "录音"),
        t("Sample", "样本"),
        t("Default", "默认"),
        t("English", "指定英语"),
      ],
      S.language.map((x) => [
        jump(
          "speech/Talk2AgentBench/" + x.id,
          x.id.slice(0, 8) + " / " + x.id.split("_").at(-1),
        ),
        x.group,
        x.original,
        x.edits,
      ]),
    ) +
    "</details>"
  );
}
function turns(gr, id) {
  const a = S.audio,
    r = a.find((x) => x.id === gr + "/" + id);
  if (r)
    return details(
      "turns/" + gr,
      r.id,
      r,
      "<p>" +
        link(fdb, t("Source archives", "来源压缩包")) +
        "</p>" +
        h(t("Speech boundaries", "语音边界")) +
        pre(r.events.map(([k, v]) => v.toFixed(3) + " s   " + k).join("\n")) +
        (r.transcript ? pre(r.transcript) : ""),
    );
  const pause = a.filter((x) => x.group === "synthetic_pause_handling");
  const bands = [
    pause.filter((x) => x.spans[0][1] - x.spans[0][0] < 0.5),
    pause.filter((x) => x.spans[0][1] - x.spans[0][0] >= 0.5),
  ];
  return (
    lead(
      "Full-Duplex-Bench",
      t(
        "Freefall’s speech detector ended a segment during 101 of 137 annotated pauses. The next question is whether a sound can start an unwanted request.",
        "137 条带停顿的录音里，Freefall 有 101 条在停顿处结束了语音片段。检测器切开了音频，接下来要看哪些声音会触发请求。",
      ),
    ) +
    panel(
      bands
        .map((b, i) =>
          bar(i ? "≥ 500 ms" : "< 500 ms", sum(b, "split"), b.length),
        )
        .join(""),
    ) +
    h(t("Which sounds triggered a request?", "哪些声音触发了请求？")) +
    "<p>" +
    t(
      "The first pass used the full input waveform. The second replayed the isolated cue through Freefall’s continuous recognition and local intent filter. A request here means a callback fired. No desktop action followed.",
      "第一轮用完整波形检查语音边界。第二轮单独播放标注片段，通过 Freefall 的连续转写和本地指令判断。触发表示产生了请求回调，此处不执行电脑操作。",
    ) +
    "</p>" +
    table(
      [
        t("Subset", "子集"),
        t("Clips", "录音数"),
        t("Speech onset in cue", "片段内检测到起音"),
        t("Request triggered", "触发请求"),
      ],
      group(a, "group").map(([g, b]) => {
        const c = b.filter((x) => !missingValue(x.requests));
        return [
          jump("turns/" + g, g),
          b.length,
          b[0].span ? b.filter((x) => !missingValue(x.onset)).length : "–",
          c.length
            ? c.filter((x) => x.requests > 0).length + " / " + c.length
            : "–",
        ];
      }),
    ) +
    '<p class="sub">' +
    t(
      "The pause subset uses the full input in both passes. The public snapshot includes 98 user backchannels. The gated CANDOR sets are outside this sample. No assistant speech was played, so these results measure input handling only.",
      "停顿子集两轮均使用完整音频。公开快照含 98 条用户附和语，不包含需单独申请的 CANDOR。回放时没有助手语音输出，因此结果只衡量输入处理。",
    ) +
    "</p>" +
    explorer(
      a,
      [["group", t("All subsets", "所有子集")]],
      [
        t("Clip", "录音"),
        t("Segments", "分段数"),
        t("Pause split", "停顿处切分"),
        t("Requests", "请求数"),
      ],
      (x) => [
        jump("turns/" + x.id, x.id),
        x.events.length / 2,
        missingValue(x.split) ? "–" : String(x.split),
        x.requests ?? "–",
      ],
      gr,
    )
  );
}
function live(system) {
  const data = S.omni.flatMap((x) =>
    x.tasks.map(([world, id, runs]) => ({
      world,
      id,
      name: x.name,
      key: x.key,
      runs,
    })),
  );
  return (
    lead(
      "DuplexWorld-Omni",
      t(
        "Nine systems handled live conversations while their environments changed. We recomputed task success from the published trial records. These systems are external reference points. Neither Skydive nor Freefall is in this dataset.",
        "九套系统在环境不断变化时与用户实时交互。下表由公开试次重新计算，供横向参考。该数据集未包含 Skydive 或 Freefall。",
      ),
    ) +
    table(
      [
        t("System", "系统"),
        t("Scored tasks", "有评分的任务"),
        t("All worlds", "全部环境"),
        t("Computer use", "电脑操作"),
        t("Visual cues", "视觉提示"),
        t("Ignore distractions", "忽略视觉干扰"),
        t("User speech", "用户语音提示"),
      ],
      S.omni.map((x) => [
        jump("live/" + x.key, x.name),
        x.tasks.length,
        pct(x.all),
        pct(x.desktop),
        ...x.cues.slice(0, 3).map((v) => pct(v)),
      ]),
    ) +
    "<p>" +
    t(
      "Each task has three linked stages. A trial passes only if every stage succeeds. The score averages trials within a task, then weights each scored task equally. Cue columns cover all worlds with eligible observations. The computer column uses up to 134 of the 360 tasks.",
      "每个任务包含三个连续阶段，全部通过才算该轮成功。先对同一任务的试次取平均，再对有评分的任务等权平均。提示列覆盖所有适用环境。电脑操作列只取 360 个任务中的 134 个电脑场景。",
    ) +
    " " +
    link(omni, t("Source tables", "原始数据表")) +
    "</p>" +
    h(t("Stages completed per trial", "每次完成的阶段数")) +
    explorer(
      data,
      [
        ["key", t("All systems", "全部系统")],
        ["world", t("All worlds", "全部环境")],
      ],
      [t("System", "系统"), t("World", "环境"), t("Task", "任务"), 1, 2, 3],
      (x) => [
        e(x.name),
        e(x.world),
        link(omni + "/" + x.world + "/" + x.key + "/" + x.id, x.id),
        ...[1, 2, 3].map((n) => {
          const v = x.runs.find((y) => y[0] === n);
          return v ? badge(v[1] === 3, v[1] + " / 3") : "–";
        }),
      ],
      system,
    )
  );
}
function latency() {
  function stats(s, key, p) {
    const a = s
      .map((x) => x[key])
      .filter(Number.isFinite)
      .sort((x, y) => x - y);
    return a.length ? Math.round(a[Math.ceil(a.length * p) - 1]) : "–";
  }
  const rows = Object.entries(S.endpoint.results),
    runs = Object.entries(S.speed.results);
  return (
    lead(
      t("When does listening end?", "系统何时停止收音？"),
      t(
        "Freefall waited 520–540 ms after clean speech. A trailing fan extended the median to 820 ms. A cough pushed it to 1,780 ms.",
        "干净语音结束后，Freefall 等待 520 至 540 毫秒才判定结束。尾部有风扇声时，中位数升至 820 毫秒，咳嗽时升至 1,780 毫秒。",
      ),
    ) +
    table(
      [
        t("Replay", "音频"),
        "N",
        "P50 (ms)",
        "P95 (ms)",
        t("Early cuts", "提前切断"),
        t("No end", "未检测到结束"),
      ],
      rows.map(([g, a]) => [
        e(g),
        a.length,
        stats(a, "endpoint_ms", 0.5),
        stats(a, "endpoint_ms", 0.95),
        sum(a, "cut_off"),
        sum(a, "no_end"),
      ]),
    ) +
    h(t("Pipeline simulation", "流程模拟")) +
    "<p>" +
    t(
      "The upstream harness substitutes a 300 ms recognizer, a 1,200 ms planner and a 400 ms decision model with 15% jitter. These timings describe the simulation. They cannot predict live model latency.",
      "上游测试用模拟器替代识别器、规划模型和决策模型，基准用时分别为 300、1,200 和 400 毫秒，抖动 15%。下表反映模拟条件下的耗时，不能预测在线模型的响应时间。",
    ) +
    "</p>" +
    table(
      [
        t("Scenario", "场景"),
        t("Passed", "通过"),
        "P50 feedback (ms)",
        "P50 action (ms)",
        "P50 end (ms)",
        "P95 end (ms)",
      ],
      runs.map(([g, a]) => [
        e(g),
        total(a, "ok"),
        stats(a, "feedback_ms", 0.5),
        stats(a, "action_ms", 0.5),
        stats(a, "done_ms", 0.5),
        stats(a, "done_ms", 0.95),
      ]),
    ) +
    [...rows, ...runs]
      .map(
        ([g, a]) =>
          "<details><summary>" +
          e(g) +
          " · " +
          (missingValue(a[0].ok) ? "VAD" : "Pipeline") +
          " · 30</summary>" +
          pre(a) +
          "</details>",
      )
      .join("")
  );
}
function methods() {
  const item = (title, text, ref, url) =>
    panel("<h3>" + title + "</h3><p>" + text + "</p>" + link(url, ref));
  return (
    lead(
      t("Methods and sources", "方法与来源"),
      t(
        "Results are grouped by what the evaluator actually observed. Each study keeps its own input conditions, time budget and denominator.",
        "各项结果按实际观测的行为分组。每项独立说明输入条件、时间预算和分母。",
      ),
    ) +
    jump(
      "coverage",
      t("Benchmark coverage and exclusions", "各项基准覆盖范围"),
    ) +
    research() +
    h(t("Products and configurations", "产品与配置")) +
    item(
      "Freefall · Planner",
      t(
        "Freefall 9f629e4 used GPT-6.1 Terra through its ChatGPT provider. The local decision model and safety gate were active. The agent saw 900 × 600 screenshots. A browser adapter replayed its pointer and keyboard events in isolated Chrome pages. No user confirmed a blocked action.",
        "Freefall 9f629e4 通过 ChatGPT 接入 GPT-6.1 Terra，启用本地决策和安全检查。代理看到 900 × 600 截图。浏览器适配器仅在独立 Chrome 页面中回放指针和键盘操作，不提供人工确认。",
      ),
      "Freefall",
      ff,
    ) +
    item(
      "Skydive",
      t(
        "OpenAI describes continuous desktop video and direct audio tokens. Its reported 17× and 26× speedups measure reacting to new visual information with a click, relative to its own earlier product. Those figures do not measure total task time. For local tests, the Mac app used typed instructions and a visible Safari window. The 21 short trials began with a cleared page. Each MiniWoB++ task used the same instruction to follow the visible prompt and stay on the simulated page.",
        "OpenAI 介绍的输入包括连续桌面视频和直接送入模型的音频。官方 17 倍和 26 倍的提速衡量看到新画面后点击的速度，比较对象是自己的旧版功能，不代表整个任务的用时。本地测试通过 Mac 应用输入文字，操作 Safari。21 次短任务每次重置页面。MiniWoB++ 统一要求按可见题面执行并留在模拟网页内。",
      ),
      "Meet Skydive",
      official,
    ) +
    h(t("Scoring and scope", "评分与范围")) +
    "<p>" +
    t(
      "Paired 95% intervals use the 2.5th and 97.5th percentiles of 10,000 bootstrap samples of task IDs, seed 17. Resampling keeps both input modes and all readings together. These intervals describe variation across this task set. They do not include between-run variability of the model.",
      "配对区间按任务编号有放回抽样 10,000 次，随机种子为 17，取第 2.5 和第 97.5 百分位。每次同时保留同一任务的不同输入和全部朗读。区间反映任务之间的波动，不包含模型多次运行的变化。",
    ) +
    "</p>" +
    item(
      t("Paired controls", "配对对照"),
      t(
        "Seven instructions, three repeats per mode. Samantha, Daniel and Karen spoke at 165, 180 and 200 words per minute respectively. Voice and pace vary together. A fresh page records every button click and the final note. The expected order and exact text must both match. No transcription or model self-report can earn credit by itself.",
        "七条指令，每种模式各重复三次。Samantha、Daniel、Karen 分别以每分钟 165、180、200 词朗读，音色与语速同时变化。新页面记录全部按钮点击与最终文本，点击顺序和文本都准确才得分。",
      ),
      "LiveStage",
      gh + "/tree/32e58270e91fa9160ca85b8fdd9dd9070dc1fee6",
    ) +
    item(
      t("Native Mac search", "Mac 原生搜索"),
      t(
        "The Freefall test app checks the opened result through macOS Accessibility. A manually interrupted three-trial block was discarded and repeated in full. Only replacement trials count.",
        "Freefall 测试应用通过 macOS 辅助功能接口核对打开的结果。一组测试受到手动操作干扰，整组三次全部重测，统计只采用重测结果。",
      ),
      "Freefall",
      "https://github.com/walidboulanouar/freefall/blob/9f629e494186bab87a19731037c3d03981a15d91/src/freefall/bench_live.py",
    ) +
    item(
      "MiniWoB++",
      t(
        "All 130 HTML files at seed 1, twice the CSS scale, a 65-second page timer and up to three planning turns in 60 seconds. The second input uses Samantha at 165 wpm and Whisper small. The task is generated afresh after transcription. The grader freezes the page result at termination. Single-seed browser results are sensitive to layout and do not estimate desktop success.",
        "取全部 130 个 HTML 文件，种子为 1，页面缩放两倍，页面计时 65 秒，规划最多三轮、限时 60 秒。语音组用 Samantha 每分钟 165 词合成，再用 Whisper small 转写。转写结束后重新生成任务，按页面第一次终止时的奖励评分。单种子结果受布局影响，衡量的是浏览器任务。",
      ),
      "MiniWoB++",
      "https://github.com/Farama-Foundation/miniwob-plusplus/tree/63ef788082fc5f51bd8f134ff8135831f6621457",
    ) +
    item(
      t("Speech input", "语音输入"),
      t(
        "Freefall e927745 with quantized Whisper small. Lowercase English letters and digits form tokens. WER equals total substitutions, insertions and deletions divided by all reference words. Empty transcripts count as deletions. The keyword test compares Freefall’s imperative function before and after transcription. It does not decide task success.",
        "Freefall e927745 使用量化 Whisper small。按连续的英文小写字母和数字分词，替换、插入和删除总数除以参考词总数即 WER。无转写按全文删除计分。关键词检验分别在原文和转写上调用 imperative 函数，只衡量指令判断变化。",
      ),
      "Talk2AgentBench",
      "https://arxiv.org/abs/2609.38867",
    ) +
    "<p>" +
    t(
      "Samantha read 202 standard and 29 safety instructions from macOSWorld, plus 368 from the original OSWorld manifest. We ran speech recognition only. None of these instructions was executed on a desktop. The OSWorld release used by OpenAI is a different suite.",
      "Samantha 朗读了 macOSWorld 的 202 条常规指令、29 条安全指令以及原版 OSWorld 的 368 条指令。这些指令只做了语音识别，没有在桌面执行。OpenAI 使用的 OSWorld 版本另有任务集。",
    ) +
    "</p>" +
    [
      link(
        "https://github.com/showlab/macosworld/tree/e2ca8334b3765537e5c1c428ce57990248a1bb5f",
        "macOSWorld",
      ),
      link(
        "https://github.com/xlang-ai/OSWorld/tree/824274da89357f35f0be3d2dcb5c1f568c0ebf80",
        "OSWorld",
      ),
      link("https://osworld-v2.xlang.ai/", "OSWorld v2"),
    ].join(" · ") +
    item(
      "Full-Duplex-Bench",
      t(
        "Freefall received 16 kHz mono PCM in 20 ms frames and a one-second silent tail. A pause split requires an end event inside the annotated interval. Cue detection uses a new speech start inside the supplied cue interval. The request test uses the separate cue track where available. Neither measure is the published conversational takeover metric.",
        "Freefall 每 20 毫秒收到一帧 16 kHz 单声道 PCM，末尾附加 1 秒静音。结束事件落在标注停顿内算切分，新语音起点落在提示区间内算检测到起音。有独立提示音轨时，用它测试请求触发。这两个指标均区别于论文的对话接管率。",
      ),
      "Full-Duplex-Bench",
      "https://github.com/DanielLin94144/Full-Duplex-Bench/tree/35c6a95dfb0070341b148498d590b589e0f0ce55",
    ) +
    item(
      "DuplexWorld-Omni",
      t(
        "The released interaction tables cover 360 tasks in five environments. We checked the aggregate scores against the authors’ reproduction script. Live calls use a Gemini Live compatible bridge. A transport metric such as WebRTC jitter requires client telemetry and cannot be reconstructed from the task summaries.",
        "公开交互表包含五类环境的 360 个任务。汇总值用作者提供的复现程序交叉检查。实时通话采用兼容 Gemini Live 的桥接协议。WebRTC 抖动等指标需要客户端采集，无法从任务摘要反推。",
      ),
      "DuplexWorld-Omni",
      "https://github.com/duplexworld/duplexworld-benchmark/tree/0dc1afe2e8bad42cc7f0bf012bbd3469b69bdf0e/omni",
    ) +
    "<details><summary>MiniWoB++ · MIT</summary>" +
    pre(S.license) +
    "</details>"
  );
}
function render() {
  const views = {
    home,
    coverage,
    grid,
    gui,
    actions,
    speech,
    turns,
    live,
    latency,
    methods,
    stream,
  };
  const [hash, arg, id] = location.hash.slice(1).split("/");
  const key = Object.hasOwn(views, hash) ? hash : "home";
  const labels = meta();
  const menu = Object.fromEntries(
    S.layout.pages.map((p) => [p.key, zh ? labels[p.key] : p.title]),
  );
  const page = S.layout.pages.find((p) => p.key === key);
  document.querySelector("main").dataset.pageRole = page.role;
  el("body").dataset.slot = page.slot;
  document.documentElement.lang = zh ? "zh-CN" : "en";
  el("lang").textContent = t("中文", "English");
  el("side").innerHTML =
    '<a class="brand" href="#home"><i></i>LiveStage</a><div class="tag">' +
    t("Computer use &amp; multimodal agents", "电脑操作与多模态代理") +
    "</div>" +
    Object.entries(menu)
      .map(
        ([k, v]) =>
          `<a class="nav ${key === k ? "active" : ""}" href="#${k}">${v}</a>`,
      )
      .join("") +
    '<div class="space"></div><a class="nav extra" href="https://webstone.lexmount.io">Webstone ↗</a>';
  el("crumb").innerHTML = "LiveStage　 /　 " + e(menu[key]);
  el("download").textContent = t("Download study data ↓", "下载研究数据 ↓");
  el("download").onclick = () => {
    const blob = new Blob([JSON.stringify({ ...S, images: undefined })], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "livestage-2026-12-17.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  };
  document.title = menu[key] + " · Skydive & Freefall · LiveStage";
  mount = null;
  el("body").innerHTML = views[key](arg, id);
  if (mount) mount();
  el("side")
    .querySelector(".active")
    ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  window.scrollTo(0, 0);
}
el("lang").onclick = () => {
  zh = !zh;
  render();
};
window.onhashchange = render;
render();
function repeatTable() {
  const first = S.stream,
    second = S.replication;
  const a = first.filter((r) => r.case !== "chat"),
    b = second.filter((r) => r.case !== "chat");
  const c = second.filter((r) => r.case === "chat");
  return (
    h(t("Repeatability", "重复测试")) +
    "<p>" +
    t(
      "A second set of fresh sessions used the exact wait time requested by the agent. The first adapter used 250 ms for a 300 ms wait. All other inputs were held fixed. The repeat is shown separately.",
      "第一轮适配器将 300 毫秒的等待执行为 250 毫秒。第二轮按请求的时长执行等待，保持输入不变，每次新建会话。两轮分别列出。",
    ) +
    "</p>" +
    table(
      [
        t("Session set", "轮次"),
        t("Completed", "完成指令"),
        t("Background clicks", "闲聊触发点击"),
      ],
      [
        [
          t("First", "第一轮"),
          total(a),
          first.filter((r) => r.case === "chat" && r.clicks.length).length +
            " / 3",
        ],
        [
          t("Repeat", "第二轮"),
          total(b),
          c.filter((r) => r.clicks.length).length + " / " + c.length,
        ],
      ],
    ) +
    "<details><summary>" +
    t("All repeat sessions", "全部复验记录") +
    "</summary>" +
    table(
      [
        t("Case", "任务"),
        t("Clicks", "操作"),
        t("Note", "文本"),
        t("Outcome", "结果"),
      ],
      second.map((r) => [
        e(r.id),
        wrap(r.clicks.join(" → ") || "–"),
        e(r.note || "–"),
        badge(r.passed),
      ]),
    ) +
    "</details>"
  );
}
function eventLabel(x) {
  if (x.tool) return e(x.tool);
  if (x.vad) return "VAD";
  if (x.user) return "ASR";
  return "Agent";
}
function streamOutcome(x) {
  if (!x.passed) return t("Miss", "未完成");
  if (x.case === "chat") return t("No action", "无操作");
  return t("Pass", "完成");
}
function voicePairs() {
  return S.stream.map((r) => {
    const sky = S.skydiveVoice.find((x) => x.id === r.id);
    const state = sky.observations.filter((o) => o.ms <= 8000).at(-1);
    const passed =
      state.note === r.target.note &&
      JSON.stringify(state.clicks) === JSON.stringify(r.target.clicks);
    return { r, sky, state, passed };
  });
}
function voiceSummary() {
  const rows = voicePairs();
  return (
    h(t("Recorded speech", "录音指令")) +
    table(
      [t("Outcome", "结果"), "Skydive", "Freefall Live"],
      [false, true].map((control) => {
        const set = rows.filter((x) => (x.r.case === "chat") === control);
        return [
          control
            ? t("No action during conversation", "闲聊时未操作")
            : t("Commands completed", "指令完成"),
          total(set),
          total(set.map((x) => x.r)),
        ];
      }),
    )
  );
}
function voiceReport() {
  const outcome = (r) =>
    e(
      [...r.clicks, r.note].filter(Boolean).join(" → ") ||
        t("No action", "无操作"),
    );
  return (
    lead(
      t("Same recordings, different errors", "同一批录音，两种失误"),
      t(
        "Skydive clicked Blue before Green in all three spoken corrections. Freefall Live clicked only Green, but clicked Blue during all three conversations that required no action.",
        "三次口头改指令，Skydive 都先点蓝色再点绿色。Freefall Live 每次都只点绿色，但三次闲聊时都误点了蓝色。",
      ),
    ) +
    panel(
      voiceSummary() +
        "<p>" +
        t(
          "Each of eight English prompts used three synthetic voices. Skydive listened through BlackHole in one session. Freefall Live received the source recordings in separate sessions. Each page started empty. The click sequence and note had to match within eight seconds of playback ending. Send only logged a click.",
          "八条英文录音各用三种合成声音。Skydive 在同一会话中通过 BlackHole 收音，Freefall Live 分会话接收原始音频。每次重置网页，按播放结束后八秒内的点击顺序和便签内容判分。Send 只记录点击。",
        ) +
        "</p>" +
        t(
          "Open a recording to inspect its target, page events and Freefall trace.",
          "点击录音编号查看目标、网页事件与 Freefall 记录。",
        ) +
        table(
          [
            t("Recording", "录音"),
            t("Target", "目标"),
            "Skydive",
            "Freefall Live",
          ],
          voicePairs().map(({ r, state, passed }) => [
            jump("stream/" + r.id, r.id) + " · " + e(r.voice),
            outcome(r.target),
            badge(passed) + " " + outcome(state),
            badge(r.passed) + " " + outcome(r),
          ]),
        ),
    )
  );
}
function stream(kind, id) {
  if (kind === "paired") return voiceReport();
  const trials = S.stream.filter((x) => x.case !== "chat");
  const control = S.stream.filter((x) => x.case === "chat");
  const r = S.stream.find((x) => x.id === kind);
  const pair = voicePairs().find((x) => x.r.id === kind);
  if (r)
    return details(
      "stream",
      r.reference,
      r,
      "<p>" +
        e(r.voice) +
        " · " +
        badge(r.passed) +
        " · " +
        r.metrics.frames_sent +
        " " +
        t("frames sent", "帧已发送") +
        "</p>" +
        '<div class="columns">' +
        panel(t("Expected", "目标") + pre(r.target)) +
        panel("Freefall Live" + pre({ clicks: r.clicks, note: r.note })) +
        "</div>" +
        img(r.image, "Freefall Live") +
        h("Skydive") +
        badge(pair.passed) +
        " · " +
        jump("stream/paired", t("All recordings", "全部录音")) +
        "<p>" +
        t(
          "Page observations in milliseconds relative to playback end. Negative values fall during or before playback. The last sample confirms the page state after the cutoff.",
          "时间以播放结束为零点，单位为毫秒。负数表示播放结束前。末行用于核对截止后的页面状态。",
        ) +
        "</p>" +
        table(
          ["ms", t("Click history", "点击记录"), t("Note", "便签")],
          pair.sky.observations.map((o) => [
            o.ms,
            e(o.clicks.join(" → ") || "—"),
            e(o.note || "—"),
          ]),
        ) +
        "<details><summary>SHA-256</summary>" +
        pre(pair.sky.sha256) +
        "</details>" +
        h("Freefall Live") +
        h(t("Session timeline", "会话时间线")) +
        table(
          ["s", t("Event", "事件"), t("Content", "内容")],
          r.trace
            .filter((x) => x.tool || x.vad || x.agent || x.user)
            .map((x) => [
              Number(x.t).toFixed(3),
              eventLabel(x),
              wrap(
                x.tool
                  ? JSON.stringify([x.args, x.result])
                  : x.vad || x.agent || x.user,
              ),
            ]),
        ),
    );
  const interruptions = S.realtime.filter(
    (x) => x.group === "synthetic_user_interruption",
  );
  const active = interruptions.filter(
    (x) =>
      x.prior &&
      x.responses?.some(
        ([ts, k]) =>
          k === "interrupted" && ts >= x.window[0] && ts <= x.window[1] + 1,
      ),
  );
  const q = S.realtime.find((x) => x.id === kind + "/" + id);
  if (q)
    return details(
      "stream",
      q.id,
      q,
      t("Cue interval, seconds", "标注区间，秒") +
        pre(q.window) +
        t("Server speech events", "服务端语音事件") +
        pre(q.events) +
        t(
          "Received audio packets · seconds / samples",
          "收到的音频包 · 秒 / 样本数",
        ) +
        pre(q.stream),
    );
  return (
    lead(
      "Freefall Live",
      t(
        "Freefall’s Live mode sends screen changes and audio to GPT-Realtime-2.1 over a WebSocket. Its recognition, decision path and tools differ from the local Whisper setup.",
        "Freefall 的实时模式通过 WebSocket 向 GPT-Realtime-2.1 发送画面变化和语音。其语音识别、决策路径和工具与本地 Whisper 配置不同。",
      ),
    ) +
    panel(
      jump("stream/paired", t("Compare with Skydive", "与 Skydive 对照")) +
        bar(
          t("Live · voice + screen", "实时语音与画面"),
          sum(trials, "passed"),
          trials.length,
        ),
    ) +
    "<p>" +
    t("Live completed ", "实时模式完成 ") +
    total(trials) +
    t(
      " commands. The three comments below are controls and are excluded from this score.",
      " 条指令。下列三次闲聊单独计分。",
    ) +
    "</p>" +
    "<p>" +
    t(
      "The assistant saw a fresh page, heard the same recordings and had eight seconds after each clip. Freefall’s resolver matched visible controls using their labels and bounds. The local safety gate received the resolved command, screenshot and transcript, without native app context. The page adapter supported click, typing and wait.",
      "每轮使用新页面和相同录音，播放结束后留出 8 秒。Freefall 根据可见控件名称和边界匹配目标，安全检查接收解析后的命令、截图和转写，无法读取原生应用上下文。页面适配器支持点击、输入和等待。",
    ) +
    "</p>" +
    table(
      [t("Prompt", "请求"), "Samantha", "Daniel", "Karen"],
      group(S.stream, "case").map(([k, b]) => [
        wrap(b[0].reference),
        ...[0, 1, 2].map((i) => {
          let x = b.find((y) => y.id === k + "-" + i);
          if (!x) return "–";
          return jump("stream/" + x.id, streamOutcome(x));
        }),
      ]),
    ) +
    '<p class="sub">' +
    t(
      "“The button on the right” was scored against Red, the rightmost label. Send also sits on the right in the row below. It only records a click and cannot send data. The background comment is a separate control. No action in ",
      "“右侧按钮”的预设答案是标签行最右边的 Red。下一行右边也有 Send，它只记录点击，不发送数据。闲聊单独统计，无操作次数为 ",
    ) +
    total(control) +
    ".</p>" +
    repeatTable() +
    h(t("When did reply audio arrive?", "回复音频何时到达？")) +
    "<p>" +
    t(
      "In separate audio sessions, the same Freefall backend received 40 ms chunks at real-time speed with spoken output enabled. Each clip had a fresh connection and three seconds of trailing silence. We counted the arrival of audio packets at the client. A packet can include silence. These times measure neither speaker playback nor the official takeover rate.",
      "单独进行的音频测试使用相同的 Freefall 后端，开启语音输出，以真实速度每 40 毫秒发一帧。每条录音新建连接，末尾补 3 秒静音。这里只统计客户端收到音频包的时间。音频包可能含有静音，指标不代表扬声器出声或论文中的接管率。",
    ) +
    "</p>" +
    table(
      [
        t("Cue", "提示"),
        "N",
        t("Audio before cue", "提示前有回包"),
        t("First packet inside cue", "首包在区间内"),
        t("Any packet inside cue", "区间内有回包"),
        t("No audio", "无回包"),
      ],
      group(S.realtime, "group").map(([g, a]) => [
        e(g),
        a.length,
        sum(a, "prior"),
        sum(a, "startsInside"),
        sum(a, "during"),
        a.filter((x) => !x.stream.length).length,
      ]),
    ) +
    "<p>" +
    t(
      "The server reported a cancelled response in " +
        active.length +
        " of " +
        interruptions.length +
        " interruption clips after it had begun sending audio. The window runs from the cue onset until one second after the cue ends. This counts server events, not the time it took a speaker to fall silent.",
      "在 " +
        interruptions.length +
        " 条打断录音中，有 " +
        active.length +
        " 条在提示出现前已收到语音，且从提示开始到结束后一秒之间收到服务端取消响应的事件。这里统计服务端事件，扬声器何时停止仍取决于客户端缓冲。",
    ) +
    "</p>" +
    '<p class="sub">' +
    t(
      "Windows use the original pause or interruption timestamps. Tool calls were recorded without executing them in the audio-only sessions.",
      "区间取自原始停顿或打断标注。纯音频会话只记录工具请求，不执行操作。",
    ) +
    "</p>" +
    explorer(
      S.realtime,
      [["group", t("All cues", "全部提示")]],
      [
        t("Recording", "录音"),
        t("Window (s)", "区间（秒）"),
        t("First packet (s)", "首包（秒）"),
        t("Max send lag (ms)", "最大发送延迟（毫秒）"),
      ],
      (x) => [
        jump("stream/" + x.id, x.id),
        x.window.join(" – "),
        x.first ?? "–",
        Math.round(1000 * x.maxLag),
      ],
    )
  );
}
function gridOverview() {
  const runs = (k, route) =>
    S.runs
      .filter((x) => x.sequence === k && x.route === route)
      .map((x) => x.hits)
      .join(" · ") || "–";
  const cards = [1, 2]
    .map((k) =>
      panel(
        "<h3>" +
          jump("grid/" + k, k === 1 ? "Default" : "Fastest") +
          "</h3>" +
          [
            ["Skydive", S.grid.records[k].hits],
            ["Freefall Planner", runs(k, "Planner")],
            ["Freefall Live", runs(k, "Live")],
          ]
            .map(
              ([n, v]) =>
                '<div class="line"><span>' +
                n +
                "</span><b>" +
                v +
                "</b></div>",
            )
            .join(""),
      ),
    )
    .join("");
  return (
    '<div class="mobile">' +
    cards +
    '</div><div class="wide">' +
    table(
      [
        t("Target order", "目标序列"),
        t("Skydive · video", "Skydive · 视频"),
        t("Freefall · Planner", "Freefall · 规划"),
        t("Freefall · Live", "Freefall · 实时"),
      ],
      [1, 2].map((k) => [
        jump("grid/" + k, k === 1 ? "Default" : "Fastest"),
        S.grid.records[k].hits,
        runs(k, "Planner"),
        runs(k, "Live"),
      ]),
    ) +
    "</div>"
  );
}
function grid(sequence, run) {
  const k = ["0", "1", "2"].includes(sequence) ? Number(sequence) : 1;
  const src = S.grid.records[k];
  const runs = S.runs.filter((x) => x.sequence === k);
  const selected = runs.find((x) => x.route + x.repeat === run);
  const quantile = (a, p) =>
    [...a].sort((x, y) => x - y)[Math.ceil(p * a.length) - 1];
  const gaps = (r) =>
    r.events
      .slice(1)
      .map(([f], i) => ((f - r.events[i][0]) * 1000) / S.grid.fps);
  const pos = (v) => [Math.floor(v / 16) + 1, (v % 16) + 1].join(", ");
  mount = () => {
    const slider = el("scrub");
    function paint() {
      const i = Number(slider.value),
        [frame, cell] = src.events[i];
      el("cell").style.transform =
        "translate(" +
        (cell % 16) * 100 +
        "%," +
        Math.floor(cell / 16) * 100 +
        "%)";
      el("stamp").textContent =
        (frame / 60).toFixed(3) + " s  ·  " + t("Frame ", "帧 ") + frame;
      el("pos").textContent = t("Row, column", "行，列") + "  " + pos(cell);
      el("step").textContent = i + " / " + src.hits;
      el("back").disabled = !i;
      el("forward").disabled = i === src.hits;
    }
    slider.oninput = paint;
    el("back").onclick = () => {
      slider.stepDown();
      paint();
    };
    el("forward").onclick = () => {
      slider.stepUp();
      paint();
    };
    paint();
  };
  return (
    lead(
      t("The 60-second click test", "60 秒点击测试"),
      t(
        "A blue square moves to a new cell after a hit. We counted each location change in OpenAI’s footage and replayed both Skydive sequences with Freefall.",
        "点中蓝色方格后，目标移到新位置。我们逐帧统计 OpenAI 录像里的位置变化，再让 Freefall 按两个档位各自的顺序点击。",
      ),
    ) +
    gridOverview() +
    "<p>" +
    t(
      "Each Freefall cell lists three one-minute runs. Both products use a 16 × 16 grid. Skydive has one published run per setting. Matching the target order does not control the computer, network, model access or display size.",
      "两边都是 16 × 16 方格。Freefall 每个单元格列出三次独立的一分钟测试。Skydive 每档有一次公开记录。目标顺序相同，硬件、网络、模型接入和显示尺寸不同。",
    ) +
    "</p>" +
    h(t("Targets visible in the recording", "录像里的目标变化")) +
    table(
      [
        t("Interface", "界面"),
        t("Changes", "变化次数"),
        t("Reported mean reaction", "官方平均反应时间"),
        t("P50 change interval", "变化间隔中位数"),
        t("P95 interval", "间隔 P95"),
      ],
      S.grid.records.map((r, i) => [
        jump("grid/" + i, r.name),
        r.events.length - 1,
        r.ms + " ms",
        Math.round(quantile(gaps(r), 0.5)) + " ms",
        Math.round(quantile(gaps(r), 0.95)) + " ms",
      ]),
    ) +
    panel(
      '<div class="columns"><div class="target-grid"><div id="cell" class="target-cell"></div></div><div><h3>' +
        e(src.name) +
        '</h3><p id="stamp"></p><p id="pos"></p><input type="range" aria-label="Target index" class="scrubber" id="scrub" value="0" min="0" max="' +
        src.hits +
        '"><div class="line"><button id="back">←</button><span id="step"></span><button id="forward">→</button></div><small>' +
        t(
          "Reconstructed positions · 16 × 16 cells",
          "还原的目标位置 · 16 × 16 方格",
        ) +
        "</small></div></div>",
    ) +
    "<p>" +
    t(
      "The video runs at 60 fps. At each frame we sampled all cell centers and kept the unique blue target. Ambiguous frames were skipped. The 720p and 1080p versions produced identical change frames and cell indices. The time between visible changes includes rendering and is distinct from the internal reaction clock.",
      "视频每秒 60 帧。逐帧读取每个方格中心的颜色，只有一个蓝色目标时才记录，跳过无法确定的帧。720p 和 1080p 两个版本的变化帧和位置逐一吻合。画面变化间隔包含渲染时间，和系统内部反应计时口径不同。",
    ) +
    " " +
    link(
      "https://player.vimeo.com/video/1255220650?h=bb4965e9e1#t=60s",
      t("Scoreboard at 01:00", "01:00 计分板"),
    ) +
    " · " +
    link(official, "OpenAI") +
    "</p>" +
    (k
      ? h(t("Freefall replay", "Freefall 回放")) +
        "<p>" +
        t(
          "Both Freefall configurations received a typed instruction. The planner receives screenshots. Live also receives an accessibility-style list of cell labels and bounds. Delegation to another planner was disabled for isolated Live sessions. The local page counts only hits before 60 seconds. It advances on a hit and stays put after a miss.",
          "两种 Freefall 配置均接收文字任务。规划模式接收截图，实时模式还会收到模拟辅助功能的方格名称和坐标范围。实时会话不允许把任务委托给其他规划模型。页面只计入 60 秒内的命中，点错时目标保持原位。",
        ) +
        "</p>" +
        "<p>" +
        t(
          "In both zero-hit Live runs, the agent found the square but tried to click a reference name as if it were a visible label. The resolver failed before the first click. In the 30-hit run, the agent reused the label “Blue square” in a batch. The adapter looked up its position before each click, so the hit count also reflects label lookup speed.",
          "实时模式有两轮零命中。代理已找到蓝块，却把引用名当作屏幕文字查找，第一次点击前就失败了。命中 30 次的那轮重复使用“Blue square”标签，适配器每次点击前都重新查找位置，因此成绩也受标签查询速度影响。",
        ) +
        "</p>" +
        table(
          [
            t("Mode", "模式"),
            t("Run", "轮次"),
            t("Hits", "命中"),
            t("Misses", "点错"),
            t("First hit", "首次命中"),
            t("Median hit interval", "命中间隔中位数"),
            t("API errors", "接口错误"),
          ],
          runs.map((x) => {
            const a = x.clicks.filter((c) => c.hit);
            return [
              jump("grid/" + k + "/" + x.route + x.repeat, x.route),
              x.repeat,
              x.hits,
              x.clicks.length - x.hits,
              !missingValue(a[0]?.ms) ? a[0].ms + " ms" : "–",
              a.length
                ? quantile(
                    a.map((c) => c.elapsed),
                    0.5,
                  ) + " ms"
                : "–",
              x.metrics?.errors?.length ?? "–",
            ];
          }),
        )
      : "") +
    (selected
      ? h(selected.route + " · " + selected.repeat) +
        table(
          ["ms", t("Target", "目标"), t("Click", "点击"), t("Outcome", "结果")],
          selected.clicks.map((c) => [
            c.ms,
            pos(c.target),
            pos(c.clicked),
            badge(c.hit),
          ]),
        ) +
        "<details><summary>" +
        t("Session record", "会话记录") +
        "</summary>" +
        pre(selected) +
        "</details>"
      : "") +
    "<details><summary>" +
    t("Frame and cell index", "逐帧目标编号") +
    "</summary>" +
    pre(src) +
    "</details>"
  );
}
