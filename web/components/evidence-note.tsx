export default function EvidenceNote({ lines }: { lines: string[] }) {
  const [title, ...paragraphs] = lines;
  return <details className="speech-check">
    <summary>{title}</summary>
    {paragraphs.map((text, index) => <p key={index}>{text}</p>)}
  </details>;
}
