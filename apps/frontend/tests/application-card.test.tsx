import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApplicationCard } from '@/components/tracker/application-card';
import type { Application } from '@/lib/api/tracker';
import { formatDate } from '@/lib/format-date';

vi.mock('@/lib/i18n', () => ({
  useTranslations: () => ({ t: (key: string) => key, locale: 'en' }),
}));
vi.mock('@dnd-kit/sortable', () => ({
  useSortable: () => ({
    attributes: {},
    listeners: {},
    setNodeRef: () => {},
    transform: null,
    transition: undefined,
    isDragging: false,
  }),
}));

const application = {
  application_id: 'a1',
  company: 'Acme',
  role: 'Engineer',
  applied_at: null,
  interview_at: null,
} as Application;

function renderCard(props: {
  selected: boolean;
  sharedResume?: boolean;
  application?: Application;
}) {
  return render(
    <ApplicationCard
      application={props.application ?? application}
      selected={props.selected}
      sharedResume={props.sharedResume ?? false}
      onToggleSelect={vi.fn()}
      onOpen={vi.fn()}
    />
  );
}

describe('ApplicationCard', () => {
  it('marks selection with an ink ring so it never reads as blue focus or an action', () => {
    renderCard({ selected: true });
    const card = screen.getByRole('checkbox').closest('.ring-2');
    expect(card).not.toBeNull();
    expect(card).toHaveClass('ring-ink');
    expect(card).not.toHaveClass('ring-primary');
  });

  it('has no selection ring when unselected', () => {
    renderCard({ selected: false });
    expect(screen.getByRole('checkbox').closest('.ring-2')).toBeNull();
  });

  it('keeps the shared-resume glyph at the 16px floor', () => {
    renderCard({ selected: false, sharedResume: true });
    const badge = screen.getByText('tracker.card.sharedResume');
    expect(badge.querySelector('svg')).toHaveClass('size-4');
    expect(badge.querySelector('svg')).not.toHaveClass('size-3');
  });

  it('shows the saved interview time only on interview cards', () => {
    const interviewAt = '2026-12-10T06:30:00.000Z';
    const { rerender } = renderCard({
      selected: false,
      application: { ...application, status: 'interview', interview_at: interviewAt },
    });
    const expected = formatDate(interviewAt, 'en', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    expect(screen.getByText(/tracker\.modal\.interviewTime:/)).toHaveTextContent(expected);

    rerender(
      <ApplicationCard
        application={{ ...application, status: 'response', interview_at: interviewAt }}
        selected={false}
        sharedResume={false}
        onToggleSelect={vi.fn()}
        onOpen={vi.fn()}
      />
    );
    expect(screen.queryByText(/tracker\.modal\.interviewTime:/)).not.toBeInTheDocument();
  });
});
