'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import type { BulkResult, CertifiableEvent } from '../../types';
import { BulkResultStep } from './bulk-result-step';
import { ConfirmStep } from './confirm-step';
import { EventStep } from './event-step';
import { PeopleStep } from './people-step';

const STEPS = ['Event', 'People', 'Check', 'Done'] as const;

/** CER-09: choose an event, choose who, look it over, done. Nothing is saved before the last step. */
export function BulkIssueWizard() {
  const [step, setStep] = useState(0);
  const [event, setEvent] = useState<CertifiableEvent | null>(null);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [result, setResult] = useState<BulkResult | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // A new step replaces the old one, so the reading position moves to its heading.
  useEffect(() => {
    if (moved.current) heading.current?.focus();
    moved.current = true;
  }, [step]);

  return (
    <div className="flex flex-col gap-xl">
      <ol className="grid grid-cols-4 gap-sm" aria-label="Steps">
        {STEPS.map((name, index) => (
          <li
            key={name}
            aria-current={index === step ? 'step' : undefined}
            className={cn(
              'relative flex flex-col gap-xs pt-md type-small',
              index === step ? 'font-medium text-primary' : 'text-muted',
            )}
          >
            <span
              aria-hidden
              className="absolute inset-x-0 top-0 h-1 overflow-hidden rounded-pill bg-border"
            >
              <span
                className={cn(
                  'block size-full origin-left bg-primary-500 transition-transform duration-slow ease-out motion-reduce:transition-none',
                  index > step && 'scale-x-0',
                )}
              />
            </span>
            <span className="tabular-nums">
              {index + 1}. {name}
            </span>
          </li>
        ))}
      </ol>
      <section
        key={step}
        aria-labelledby="wizard-step"
        className="animate-enter flex flex-col gap-lg"
      >
        <h2
          id="wizard-step"
          ref={heading}
          tabIndex={-1}
          className="type-h2 text-primary outline-none"
        >
          {
            [
              'Which event?',
              'Who gets a certificate?',
              'Is this right?',
              'Certificates issued',
            ][step]
          }
        </h2>
        {step === 0 && (
          <EventStep
            chosen={event}
            onChoose={(next) => {
              if (next.id !== event?.id) setChosen(new Set());
              setEvent(next);
            }}
            onNext={() => setStep(1)}
          />
        )}
        {step === 1 && event && (
          <PeopleStep
            event={event}
            chosen={chosen}
            onChange={setChosen}
            onBack={() => setStep(0)}
            onNext={() => setStep(2)}
          />
        )}
        {step === 2 && event && (
          <ConfirmStep
            event={event}
            chosen={chosen}
            onBack={() => setStep(1)}
            onDone={(done) => {
              setResult(done);
              setStep(3);
            }}
          />
        )}
        {step === 3 && event && result && (
          <BulkResultStep
            event={event}
            result={result}
            onAgain={() => {
              setEvent(null);
              setChosen(new Set());
              setStep(0);
            }}
          />
        )}
      </section>
    </div>
  );
}
