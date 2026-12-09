import { EmailRow } from "@/components/email-cleaner/email-row";
import type { EmailMessage } from "@/lib/email-data";
import { jobStatusOf, type JobStatus } from "@/lib/email-logic";

const sections: { status: JobStatus; title: string; description: string; empty: string }[] = [
  { status: "invitation", title: "Invitations", description: "Interviews and next steps", empty: "No invitations yet." },
  { status: "rejection", title: "Rejections", description: "Applications that didn’t move forward", empty: "No rejections." },
  { status: "update", title: "Other updates", description: "Confirmations, status changes, and job alerts", empty: "No other updates." },
];

interface JobsViewProps {
  emails: EmailMessage[];
  onOpenEmail: (id: string) => void;
}

export function JobsView({ emails, onOpenEmail }: JobsViewProps) {
  const jobs = emails.filter((email) => email.category === "jobs");
  const data = sections.map((section) => ({
    ...section,
    items: jobs.filter((email) => jobStatusOf(email) === section.status),
  }));

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Job applications</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
        Your application emails, separated into invitations, rejections, and everything else.
      </p>

      <section className="mt-6 grid grid-cols-3 gap-3" aria-label="Job application totals">
        {data.map((section) => (
          <div key={section.status} className="rounded-lg border bg-card p-4" data-testid={`jobs-${section.status}`}>
            <p className="truncate text-sm text-muted-foreground">{section.title}</p>
            <p className="mt-3 text-3xl font-semibold tabular-nums tracking-tight">{section.items.length}</p>
          </div>
        ))}
      </section>

      {data.map((section) => (
        <section key={section.status} className="mt-4 overflow-hidden rounded-lg border bg-card" aria-label={section.title}>
          <div className="flex items-start justify-between gap-3 border-b px-4 py-3.5 sm:px-5">
            <div className="min-w-0">
              <h2 className="text-sm font-medium">{section.title}</h2>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{section.description}</p>
            </div>
            <span className="text-xs tabular-nums text-muted-foreground">{section.items.length}</span>
          </div>
          {section.items.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted-foreground">{section.empty}</p>
          ) : (
            <ul>
              {section.items.map((email) => (
                <EmailRow key={email.id} email={email} onOpen={onOpenEmail} />
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
