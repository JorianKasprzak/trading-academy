import { lessonSources } from '../domain/lesson-support';
import { deeperLessons } from '../domain/deeper-lessons';
export default function LessonDepth({ id }: { id: string }) {
  const content = deeperLessons[id];
  if (!content) return null;
  return (
    <details className="lesson-depth">
      <summary>Learn more · background and calculations</summary>
      {content.map((p) => (
        <p key={p}>{p}</p>
      ))}
      <a
        href={
          lessonSources[id] ||
          (id === 'risk'
            ? 'https://www.cmegroup.com/education/courses/trade-and-risk-management/proper-position-size'
            : id === 'orders' || id === 'news'
              ? 'https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-15'
              : 'https://www.fidelity.com/learning-center/trading-investing/technical-analysis/technical-indicator-guide')
        }
        target="_blank"
        rel="noreferrer"
      >
        Further reading ↗
      </a>
    </details>
  );
}
