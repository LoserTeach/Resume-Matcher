import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { InterviewQuestionsDialog } from '@/components/tracker/interview-questions-dialog';
import { listInterviewQuestions } from '@/lib/api/tracker';

vi.mock('@/lib/i18n', () => ({
  useTranslations: () => ({ t: (key: string) => key }),
}));

vi.mock('@/lib/api/tracker', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/api/tracker')>()),
  listInterviewQuestions: vi.fn(),
}));

describe('InterviewQuestionsDialog', () => {
  it('shows each question with its application source', async () => {
    vi.mocked(listInterviewQuestions).mockResolvedValue([
      {
        question_id: 'q1',
        application_id: 'a1',
        question: 'How do you design for failure?',
        company: 'Acme',
        role: 'Backend Engineer',
      },
    ]);

    render(<InterviewQuestionsDialog open onOpenChange={vi.fn()} />);

    expect(await screen.findByText('How do you design for failure?')).toBeInTheDocument();
    expect(screen.getByText(/Acme/)).toHaveTextContent('Backend Engineer');
  });

  it('shows a generic error when loading fails', async () => {
    vi.mocked(listInterviewQuestions).mockRejectedValue(new Error('offline'));

    render(<InterviewQuestionsDialog open onOpenChange={vi.fn()} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('tracker.questions.loadFailed');
  });
});
