import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import Resumes from './Resumes';

const mocks = vi.hoisted(() => ({
  getResumes: vi.fn(),
  getResume: vi.fn(),
  uploadResume: vi.fn(),
  retryResume: vi.fn(),
  deleteResume: vi.fn()
}));

vi.mock('../features/resume/resumeApi', () => ({
  useGetResumesQuery: mocks.getResumes,
  useGetResumeQuery: mocks.getResume,
  useUploadResumeMutation: mocks.uploadResume,
  useRetryResumeMutation: mocks.retryResume,
  useDeleteResumeMutation: mocks.deleteResume
}));

describe('Resume Management page', () => {
  beforeEach(() => {
    mocks.getResumes.mockReturnValue({
      data: { data: { resumes: [] }, meta: {} },
      isLoading: false,
      isError: false,
      refetch: vi.fn()
    });
    mocks.getResume.mockReturnValue({
      data: undefined,
      isFetching: false,
      refetch: vi.fn()
    });
    mocks.uploadResume.mockReturnValue([vi.fn(), { isLoading: false }]);
    mocks.retryResume.mockReturnValue([vi.fn(), { isLoading: false }]);
    mocks.deleteResume.mockReturnValue([vi.fn(), { isLoading: false }]);
  });

  test('tells the user a durable upload is waiting when Redis enqueue fails', async () => {
    mocks.uploadResume.mockReturnValue([
      vi.fn().mockReturnValue({
        unwrap: async () => ({
          data: {
            resume: { _id: 'resume-pending-id' },
            processingQueued: false
          }
        })
      }),
      { isLoading: false }
    ]);

    const { container } = render(<Resumes />);
    const fileInput = container.querySelector('input[type="file"]');
    fireEvent.change(fileInput, {
      target: { files: [new File(['%PDF-1.7'], 'resume.pdf', { type: 'application/pdf' })] }
    });

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(
        'Resume saved securely. Processing will start when the queue is available.'
      );
    });
    expect(screen.queryByText('Could not upload the resume.')).not.toBeInTheDocument();
  });
});
