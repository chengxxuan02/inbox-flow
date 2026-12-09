import { useState, type FormEvent, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronDown, ChevronUp, Loader2, Send, Sparkles, Trash2 } from "lucide-react";

import { EmailRow, statusBadges, Tag } from "@/components/email-cleaner/email-row";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { inboxRecommendations, MAX_QUESTION_LENGTH, toAssistantEmails } from "@/lib/assistant-logic";
import { askAssistant, type AssistantReply } from "@/lib/assistant.functions";
import type { EmailMessage } from "@/lib/email-data";

const examples = [
  "Show me all emails related to job applications",
  "Summarise my important unread emails",
  "Which promotions could I delete?",
  "Who is waiting for a reply from me?",
];

interface Exchange {
  id: number;
  question: string;
  reply: AssistantReply | null;
}

interface AssistantViewProps {
  emails: EmailMessage[];
  onOpenEmail: (id: string) => void;
  onTrash: (ids: string[]) => void;
}

export function AssistantView({ emails, onOpenEmail, onTrash }: AssistantViewProps) {
  const [question, setQuestion] = useState("");
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const ask = useServerFn(askAssistant);
  const recommendations = inboxRecommendations(emails);
  const byId = new Map(emails.map((email) => [email.id, email]));
  const present = (ids: string[]) => ids.flatMap((id) => byId.get(id) ?? []);

  const settle = (id: number, reply: AssistantReply) =>
    setExchanges((current) => current.map((item) => (item.id === id ? { ...item, reply } : item)));

  const mutation = useMutation({
    mutationFn: (variables: { id: number; question: string }) =>
      ask({ data: { question: variables.question, emails: toAssistantEmails(emails) } }),
    onSuccess: (reply, variables) => settle(variables.id, reply),
    onError: (_error, variables) =>
      settle(variables.id, { ok: false, error: "The assistant could not be reached. Check your connection and try again." }),
  });

  const submit = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || mutation.isPending) return;
    const id = Date.now();
    setExchanges((current) => [...current, { id, question: trimmed, reply: null }]);
    setQuestion("");
    mutation.mutate({ id, question: trimmed });
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    submit(question);
  };

  return (
    <div>
      <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
        <Sparkles className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        AI Assistant
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
        Get suggestions for tidying this inbox, or ask a question in your own words. You always review the emails before anything is moved.
      </p>

      <section className="mt-6" aria-label="Recommendations">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-medium">Recommendations</h2>
          <Tag>Worked out from your inbox, not by AI</Tag>
        </div>
        {recommendations.length === 0 ? (
          <p className="mt-3 rounded-lg border bg-card px-6 py-10 text-center text-sm text-muted-foreground">
            Nothing to suggest. This inbox is in good shape.
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            {recommendations.map((item) => (
              <ReviewCard
                key={item.id}
                label={item.title}
                emails={present(item.emailIds)}
                canTrash={item.canTrash}
                onOpenEmail={onOpenEmail}
                onTrash={onTrash}
              >
                <h3 className="text-sm font-medium">{item.title}</h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{item.explanation}</p>
              </ReviewCard>
            ))}
          </div>
        )}
      </section>

      <section className="mt-8" aria-label="Ask the assistant">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-medium">Ask about your inbox</h2>
          <Tag>Answered by AI</Tag>
        </div>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          Your question is sent to an AI model together with the sender, subject and preview of the emails in this sample inbox.
        </p>

        {exchanges.length > 0 && (
          <div className="mt-4 space-y-3" data-testid="assistant-answers">
            {exchanges.map((item) => {
              const matched = item.reply?.ok ? present(item.reply.emailIds) : [];
              return (
                <ReviewCard
                  key={item.id}
                  label={item.question}
                  emails={matched}
                  canTrash
                  onOpenEmail={onOpenEmail}
                  onTrash={onTrash}
                >
                  <p className="text-sm font-medium">{item.question}</p>
                  {item.reply === null ? (
                    <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground" role="status">
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Reading your inbox…
                    </p>
                  ) : item.reply.ok ? (
                    <p className="mt-2 whitespace-pre-line text-sm leading-6">{item.reply.answer}</p>
                  ) : (
                    <p className="mt-2 text-sm leading-6 text-destructive" role="alert">{item.reply.error}</p>
                  )}
                </ReviewCard>
              );
            })}
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <Input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            maxLength={MAX_QUESTION_LENGTH}
            placeholder="Ask about your emails"
            aria-label="Ask about your emails"
          />
          <Button type="submit" disabled={!question.trim() || mutation.isPending}>
            <Send aria-hidden="true" />
            Ask
          </Button>
        </form>
        <div className="mt-3 flex flex-wrap gap-2">
          {examples.map((example) => (
            <Button key={example} type="button" variant="outline" size="sm" className="h-auto whitespace-normal py-1.5 text-left" disabled={mutation.isPending} onClick={() => submit(example)}>
              {example}
            </Button>
          ))}
        </div>
      </section>
    </div>
  );
}

interface ReviewCardProps {
  label: string;
  emails: EmailMessage[];
  canTrash: boolean;
  onOpenEmail: (id: string) => void;
  onTrash: (ids: string[]) => void;
  children: ReactNode;
}

/** A suggestion or answer with the emails it is about; nothing is moved until they have been shown. */
function ReviewCard({ label, emails, canTrash, onOpenEmail, onTrash, children }: ReviewCardProps) {
  const [open, setOpen] = useState(false);
  const noun = emails.length === 1 ? "email" : "emails";

  return (
    <article className="overflow-hidden rounded-lg border bg-card">
      <div className="p-4 sm:p-5">
        {children}
        {emails.length > 0 && (
          <Button variant="outline" size="sm" className="mt-3" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`${open ? "Hide" : "Review"} ${emails.length} ${noun}: ${label}`}>
            {open ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
            {open ? "Hide" : "Review"} {emails.length} {noun}
          </Button>
        )}
      </div>
      {open && emails.length > 0 && (
        <div className="border-t">
          <ul>
            {emails.map((email) => (
              <EmailRow key={email.id} email={email} onOpen={onOpenEmail} badges={statusBadges(email)} onTrash={(item) => onTrash([item.id])} />
            ))}
          </ul>
          {canTrash && (
            <div className="border-t px-4 py-3 sm:px-5">
              <Button variant="outline" size="sm" onClick={() => onTrash(emails.map((email) => email.id))}>
                <Trash2 aria-hidden="true" />
                Move {emails.length === 1 ? "this email" : `these ${emails.length} emails`} to trash
              </Button>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
