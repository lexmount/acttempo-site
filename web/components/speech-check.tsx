export const speechStudy = "403d659cd223095f9f5a625fae4557c6f75553537d04e375b9eba31215038eed";

export default function SpeechCheck({ zh }: { zh: boolean }) {
  return <details className="speech-check">
    <summary>{zh ? "怎么确认 Skydive 听到了，却没发声？" : "How did we check that Skydive heard the prompt?"}</summary>
    <p>{zh ? "我们请 Skydive 先读出一个随机词，再填进空白输入框。它正确填入了只在录音里出现的 lighthouse，却没有读出声。另两次复测分别询问手机趋势和吃水果的好处，两次都没有语音回答。" : "We asked Skydive to say a random word and type it into a blank field. It typed “lighthouse” correctly without saying it. We also replayed two prompts, one about phones and one about fruit. Neither produced speech."}</p>
    <p>{zh ? "三次复测中，应用音轨和系统混音都没有声音，Core Audio 只记录到测试程序送入的语音。作为对照，300 毫秒的测试音在三处均可检测到。复测使用 1002633 版，原评测使用 1002610 版，复测不计入原来的 400 条。" : "In all three checks, the app and system tracks were silent. Core Audio logged only the input feeder. A 300 ms test tone registered on both tracks and in Core Audio. These checks used build 1002633. The 400 scored clips used build 1002610."}</p>
  </details>;
}
