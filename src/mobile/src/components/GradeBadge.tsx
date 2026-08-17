import type { SubmissionStatus } from "../types/quiz";
import { statusColors } from "../theme/tokens";
import { Badge } from "./Badge";

const LABEL: Record<SubmissionStatus, string> = {
  submitted: "Pending",
  graded: "Graded",
};

export function GradeBadge({ status }: { status: SubmissionStatus }) {
  return <Badge label={LABEL[status]} color={statusColors[status]} />;
}
