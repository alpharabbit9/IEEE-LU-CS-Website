import { FormField } from '@/components/ui/form';
import { chapterToday } from '@/lib/dates';

/** The two things an admin may set; everything else follows from the record. */
export function IssueDetailsFields() {
  const today = chapterToday();
  return (
    <div className="grid gap-md sm:grid-cols-2">
      <FormField
        name="title"
        label="Title (optional)"
        maxLength={120}
        autoComplete="off"
        hint="Left empty: “Certificate of Participation” or what fits the role."
      />
      <FormField
        name="issueDate"
        type="date"
        label="Date of issue"
        defaultValue={today}
        max={today}
        required
      />
    </div>
  );
}

export function readIssueDetails(form: HTMLFormElement) {
  const data = new FormData(form);
  const text = (name: string) =>
    String(data.get(name) ?? '').trim() || undefined;
  return { title: text('title'), issueDate: text('issueDate') };
}
