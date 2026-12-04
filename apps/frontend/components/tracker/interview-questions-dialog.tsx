'use client';

import React, { useEffect, useState } from 'react';
import { SpinnerGap } from '@phosphor-icons/react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { useTranslations } from '@/lib/i18n';
import { listInterviewQuestions, type ApplicationInterviewQuestion } from '@/lib/api/tracker';

interface InterviewQuestionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InterviewQuestionsDialog({ open, onOpenChange }: InterviewQuestionsDialogProps) {
  const { t } = useTranslations();
  const [questions, setQuestions] = useState<ApplicationInterviewQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    listInterviewQuestions()
      .then((items) => {
        if (!cancelled) setQuestions(items);
      })
      .catch(() => {
        if (!cancelled) {
          setQuestions([]);
          setError(t('tracker.questions.loadFailed'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>{t('tracker.questions.title')}</DialogTitle>
          <DialogDescription>{t('tracker.questions.description')}</DialogDescription>
        </DialogHeader>

        <DialogBody>
          {loading ? (
            <div role="status" className="py-8">
              <SpinnerGap aria-hidden="true" className="size-5 animate-spin text-steel" />
              <span className="sr-only">{t('common.loading')}</span>
            </div>
          ) : error ? (
            <Alert tone="error">{error}</Alert>
          ) : questions.length === 0 ? (
            <EmptyState
              variant="framed"
              title={t('tracker.questions.emptyTitle')}
              description={t('tracker.questions.emptyDescription')}
            />
          ) : (
            <ul className="space-y-3">
              {questions.map((item) => (
                <li
                  key={item.question_id}
                  className="border border-ink bg-canvas p-3 shadow-sw-nested"
                >
                  <p className="font-mono text-xs uppercase tracking-wide text-steel">
                    {item.company || t('tracker.card.companyUnknown')}
                    {' · '}
                    {item.role || t('tracker.card.roleUnknown')}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-ink-soft">{item.question}</p>
                </li>
              ))}
            </ul>
          )}
        </DialogBody>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t('common.close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
