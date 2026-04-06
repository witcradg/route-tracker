import type { DrivingRouteIssue } from "@/application/driving-routes/contract";

type DrivingRouteIssueSectionsProps = {
  invalidRows: DrivingRouteIssue[];
  duplicateRows: DrivingRouteIssue[];
};

export function DrivingRouteIssueSections({
  invalidRows,
  duplicateRows,
}: DrivingRouteIssueSectionsProps) {
  return (
    <div className="route-issues-stack">
      <IssueSection
        title="Invalid rows"
        description="Rows missing required fields or rows that could not be mapped."
        issues={invalidRows}
      />
      <IssueSection
        title="Duplicate rows"
        description="Rows that resolve to the same mapped coordinates."
        issues={duplicateRows}
      />
    </div>
  );
}

function IssueSection({
  title,
  description,
  issues,
}: {
  title: string;
  description: string;
  issues: DrivingRouteIssue[];
}) {
  return (
    <section className="route-support-card">
      <div className="route-issue-header">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <span className="route-issue-count">{issues.length}</span>
      </div>

      {issues.length === 0 ? (
        <p className="route-muted">No issues in this section.</p>
      ) : (
        <ul className="route-issue-list">
          {issues.map((issue) => (
            <li key={issue.id}>
              <span className="route-issue-label">{issue.label}</span>
              <div>
                <strong>{issue.locationName ?? "Unknown location"}</strong>
                <p>{issue.addressText ?? "No address available"}</p>
                <p>{issue.message}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
