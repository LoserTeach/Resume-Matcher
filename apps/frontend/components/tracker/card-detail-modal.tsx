'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SpinnerGap, PencilSimple, Trash } from '@phosphor-icons/react';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Alert } from '@/components/ui/alert';
import { StatusIndicator } from '@/components/ui/status-indicator';
import { FollowUpPanel } from '@/components/tracker/follow-up-panel';
import { useTranslations } from '@/lib/i18n';
import { formatDate } from '@/lib/format-date';
import {
  addInterviewQuestion,
  deleteInterviewQuestion,
  getApplicationDetail,
  updateApplication,
  type ApplicationDetail,
} from '@/lib/api/tracker';

interface CardDetailModalProps {
  applicationId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: () => void;
}

function toDateTimeLocalValue(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function toIsoDateTime(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function CardDetailModal({
  applicationId,
  open,
  onOpenChange,
  onUpdated,
}: CardDetailModalProps) {
  const { t, locale } = useTranslations();
  const router = useRouter();
  const [detail, setDetail] = useState<ApplicationDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [interviewAt, setInterviewAt] = useState('');
  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [question, setQuestion] = useState('');
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [deletingQuestionId, setDeletingQuestionId] = useState<string | null>(null);
  const [questionError, setQuestionError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !applicationId) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getApplicationDetail(applicationId)
      .then((data) => {
        if (cancelled) return;
        setDetail(data);
        setInterviewAt(toDateTimeLocalValue(data.interview_at));
        setNotes(data.notes ?? '');
        setNotesError(null);
        setQuestion('');
        setDeletingQuestionId(null);
        setQuestionError(null);
      })
      .catch(() => {
        if (!cancelled) setDetail(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, applicationId]);

  // Keep textarea Enter from bubbling to dialog/global handlers.
  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter') e.stopPropagation();
  };

  const handleSaveNotes = async () => {
    if (!applicationId) return;
    setSavingNotes(true);
    setNotesError(null);
    try {
      const updated = await updateApplication(applicationId, {
        notes,
        ...(detail?.status === 'interview' ? { interview_at: toIsoDateTime(interviewAt) } : {}),
      });
      setDetail((current) =>
        current?.application_id === updated.application_id ? { ...current, ...updated } : current
      );
      onUpdated();
    } catch {
      // Show a generic message — never echo raw backend error text inline,
      // which could contain sensitive values.
      setNotesError(t('common.error'));
    } finally {
      setSavingNotes(false);
    }
  };

  const handleAddQuestion = async () => {
    if (!applicationId || !question.trim()) return;
    const targetId = applicationId;
    setSavingQuestion(true);
    setQuestionError(null);
    try {
      const created = await addInterviewQuestion(targetId, question.trim());
      setDetail((current) =>
        current?.application_id === targetId
          ? {
              ...current,
              interview_questions: [created, ...(current.interview_questions ?? [])],
            }
          : current
      );
      setQuestion('');
    } catch {
      setQuestionError(t('tracker.questions.addFailed'));
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!applicationId) return;
    const targetId = applicationId;
    setDeletingQuestionId(questionId);
    setQuestionError(null);
    try {
      await deleteInterviewQuestion(targetId, questionId);
      setDetail((current) =>
        current?.application_id === targetId
          ? {
              ...current,
              interview_questions: (current.interview_questions ?? []).filter(
                (item) => item.question_id !== questionId
              ),
            }
          : current
      );
    } catch {
      setQuestionError(t('tracker.questions.deleteFailed'));
    } finally {
      setDeletingQuestionId(null);
    }
  };

  const resumeAvailable = Boolean(detail?.resume);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>{detail?.company || t('tracker.card.companyUnknown')}</DialogTitle>
          <DialogDescription>{detail?.role || t('tracker.card.roleUnknown')}</DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4">
          {loading ? (
            <div role="status" className="py-8">
              <SpinnerGap aria-hidden="true" className="size-5 animate-spin text-steel" />
              <span className="sr-only">{t('common.loading')}</span>
            </div>
          ) : detail ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3 font-mono text-xs uppercase text-ink-soft">
                <StatusIndicator tone="neutral">
                  {t(`tracker.columns.${detail.status}`)}
                </StatusIndicator>
                {detail.applied_at && (
                  <span className="tabular-nums">
                    {formatDate(detail.applied_at, locale, { month: 'short', year: 'numeric' })}
                  </span>
                )}
              </div>

              {detail.status === 'interview' && (
                <div className="space-y-1">
                  <Label htmlFor="card-interview-at">{t('tracker.modal.interviewTime')}</Label>
                  <Input
                    id="card-interview-at"
                    type="datetime-local"
                    step="60"
                    value={interviewAt}
                    onChange={(e) => setInterviewAt(e.target.value)}
                  />
                </div>
              )}

              <div className="space-y-1">
                <Label>{t('tracker.modal.jobDescription')}</Label>
                <div className="max-h-48 overflow-y-auto whitespace-pre-wrap border border-ink bg-canvas p-3 text-sm">
                  {detail.job_content || t('tracker.modal.noJobDescription')}
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="card-notes">{t('tracker.modal.notes')}</Label>
                <Textarea
                  id="card-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  onKeyDown={handleTextareaKeyDown}
                  placeholder={t('tracker.modal.notesPlaceholder')}
                  rows={3}
                />
                {notesError && <Alert tone="error">{notesError}</Alert>}
                <div className="flex justify-end">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleSaveNotes}
                    disabled={savingNotes}
                  >
                    {savingNotes ? (
                      <>
                        <SpinnerGap aria-hidden="true" className="animate-spin" />
                        {t('common.saving')}
                      </>
                    ) : (
                      t(
                        detail.status === 'interview'
                          ? 'tracker.modal.saveDetails'
                          : 'tracker.modal.saveNotes'
                      )
                    )}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="interview-question">{t('tracker.questions.currentTitle')}</Label>
                {(detail.interview_questions ?? []).length > 0 ? (
                  <ul className="space-y-2">
                    {detail.interview_questions.map((item) => (
                      <li
                        key={item.question_id}
                        className="flex items-start gap-3 border border-ink bg-canvas p-3 shadow-sw-nested"
                      >
                        <p className="min-w-0 flex-1 whitespace-pre-wrap text-sm text-ink-soft">
                          {item.question}
                        </p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => handleDeleteQuestion(item.question_id)}
                          disabled={deletingQuestionId === item.question_id}
                          aria-label={t('tracker.questions.deleteAria', {
                            question: item.question,
                          })}
                        >
                          {deletingQuestionId === item.question_id ? (
                            <SpinnerGap aria-hidden="true" className="animate-spin" />
                          ) : (
                            <Trash aria-hidden="true" />
                          )}
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="font-mono text-xs text-steel">
                    {t('tracker.questions.currentEmpty')}
                  </p>
                )}
                <Textarea
                  id="interview-question"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={handleTextareaKeyDown}
                  placeholder={t('tracker.questions.placeholder')}
                  rows={2}
                />
                {questionError && <Alert tone="error">{questionError}</Alert>}
                <div className="flex justify-end">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleAddQuestion}
                    disabled={savingQuestion || !question.trim()}
                  >
                    {savingQuestion ? (
                      <>
                        <SpinnerGap aria-hidden="true" className="animate-spin" />
                        {t('tracker.questions.adding')}
                      </>
                    ) : (
                      t('tracker.questions.add')
                    )}
                  </Button>
                </div>
              </div>

              {(detail.status === 'applied' || detail.status === 'no_response') && (
                <FollowUpPanel
                  key={detail.application_id}
                  application={detail}
                  onMoved={() => {
                    // The modal may show another card by the time the move finishes.
                    const movedId = detail.application_id;
                    setDetail((current) =>
                      current?.application_id === movedId
                        ? { ...current, status: 'no_response' }
                        : current
                    );
                    onUpdated();
                  }}
                />
              )}

              {!resumeAvailable && (
                <Alert tone="warning">{t('tracker.modal.resumeUnavailable')}</Alert>
              )}
            </div>
          ) : (
            <p className="py-6 font-mono text-sm text-steel">{t('tracker.modal.loadFailed')}</p>
          )}
        </DialogBody>

        <DialogFooter>
          <Button
            type="button"
            onClick={() => {
              if (detail?.resume_id) router.push(`/builder?id=${detail.resume_id}`);
            }}
            disabled={!resumeAvailable}
          >
            <PencilSimple aria-hidden="true" />
            {t('tracker.modal.editResume')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
