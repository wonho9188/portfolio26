import { useId } from "react";
import type { Post } from "../data/content";

export default function ArticleExercises({
  exercises,
  anchorId,
  headingAs: Heading = "h2",
}: {
  exercises: Post["exercises"];
  anchorId: string;
  headingAs?: "h2" | "h3";
}) {
  const id = useId();
  if (!exercises?.length) return null;
  return (
    <section id={anchorId} className="article-exercises" aria-labelledby={id}>
      <Heading id={id}>연습문제</Heading>
      <p className="exercise-intro">
        먼저 스스로 풀어 보고, 정답과 해설을 펼쳐 확인해 보세요.
      </p>
      <ol className="exercise-list">
        {exercises.map((exercise, index) => (
          <li key={exercise.question}>
            <span className="exercise-number">문제 {index + 1}</span>
            <p className="exercise-question">{exercise.question}</p>
            <details className="exercise-solution">
              <summary>정답·해설 보기</summary>
              <div>
                <p className="exercise-answer">{exercise.answer}</p>
                <p>{exercise.explanation}</p>
              </div>
            </details>
          </li>
        ))}
      </ol>
    </section>
  );
}
