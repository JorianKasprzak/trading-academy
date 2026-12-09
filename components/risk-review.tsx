import { riskReminder } from '../domain/lesson-support';
export default function RiskReview({ id }: { id: string }) {
  return (
    <aside className="risk-review">
      <strong>RISK CHECK · EVERY TRADE</strong>
      <p>{riskReminder(id)}</p>
      <small>
        Choose the loss budget first → choose the stop → calculate the amount.
        The 1% guideline is optional, not a guarantee of safety.
      </small>
    </aside>
  );
}
