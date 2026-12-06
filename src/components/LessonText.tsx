import { Fragment } from "react";

export type LessonEmphasis = { strong?: string[]; underline?: string[] };

// Editorial marks are explicit per section; render text safely without HTML parsing.
export default function LessonText({
  text,
  emphasis,
  sourceLink,
}: {
  text: string;
  emphasis?: LessonEmphasis;
  sourceLink?: string;
}) {
  const terms = new Set(emphasis?.strong ?? []);
  const underlines = new Set(emphasis?.underline ?? []);
  const phrases = [...new Set([...terms, ...underlines, sourceLink ?? ""])]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  if (!phrases.length) return <>{text}</>;
  const pattern = new RegExp(
    `(${phrases.map((phrase) => phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`,
    "gu",
  );
  return (
    <>
      {text.split(pattern).map((part, index) =>
        part === sourceLink ? (
          <a
            className="article-inline-source"
            href={sourceLink}
            target="_blank"
            rel="noopener noreferrer"
            key={index}
          >
            {part}
          </a>
        ) : terms.has(part) ? (
          <strong className="lesson-term" key={index}>
            {part}
          </strong>
        ) : underlines.has(part) ? (
          <span className="lesson-underline" key={index}>
            {part}
          </span>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}
