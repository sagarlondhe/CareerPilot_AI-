import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, vi, test, expect } from 'vitest';
import Profile from './Profile';

afterEach(cleanup);

const mockPatchSection = vi.hoisted(() => vi.fn(() => ({
  unwrap: () => Promise.resolve()
})));
const mockUpdateDetails = vi.hoisted(() => vi.fn(() => ({
  unwrap: () => Promise.resolve()
})));

const mockProfile = vi.hoisted(() => ({
  data: {
    data: {
      profile: {
        headline: 'Software Engineer',
        professionalSummary: 'Builds accessible products.',
        workExperience: [{ _id: '507f1f77bcf86cd799439011', company: 'Example', jobTitle: 'Engineer' }],
        education: [{ _id: '507f1f77bcf86cd799439012', institution: 'University', degree: 'BSc' }],
        technicalSkills: [{ _id: '507f1f77bcf86cd799439013', name: 'JavaScript', proficiencyLevel: 'advanced' }],
        softSkills: [],
        projects: [],
        certifications: [],
        achievements: [],
        completion: { percentage: 25 }
      }
    }
  }
}));

vi.mock('zod', () => {
  let chain;
  chain = new Proxy(function zChain() { return chain; }, {
    get(_target, property) {
      if (property === 'coerce') return { number: () => chain };
      if (property === 'preprocess') return () => chain;
      return () => chain;
    },
    apply() {
      return chain;
    }
  });
  return { z: chain };
});

vi.mock('react-hook-form', () => ({
  useForm: () => ({
    register: () => ({}),
    reset: vi.fn(),
    handleSubmit: (handler) => (event) => {
      event?.preventDefault();
      handler({});
    },
    formState: { errors: {} }
  })
}));

vi.mock('../features/profile/profileApi', () => ({
  useGetProfileQuery: () => ({
    ...mockProfile,
    isLoading: false,
    isError: false
  }),
  usePatchProfileSectionMutation: () => [mockPatchSection, { isLoading: false }],
  useUpdateProfileDetailsMutation: () => [mockUpdateDetails, { isLoading: false }],
  useAddProfileEntryMutation: () => [vi.fn()],
  useRemoveProfileEntryMutation: () => [vi.fn()]
}));

test('renders career profile overview and completion', () => {
  render(<Profile />);
  expect(screen.getByRole('heading', { name: /career profile/i })).toBeInTheDocument();
  expect(screen.getByText(/25%/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /save profile/i })).toBeInTheDocument();
});

test('opens and cancels repeated-entry editing', () => {
  render(<Profile />);

  fireEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0]);
  expect(screen.getByRole('heading', { name: 'Edit profile entry' })).toBeInTheDocument();
  const editor = screen.getByRole('heading', { name: 'Edit profile entry' }).closest('article');
  fireEvent.click(within(editor).getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('heading', { name: 'Edit profile entry' })).not.toBeInTheDocument();
});

test('shows a success toast after saving the career profile', async () => {
  mockPatchSection.mockImplementation(() => ({ unwrap: () => Promise.resolve() }));
  render(<Profile />);

  fireEvent.submit(screen.getByRole('button', { name: /save profile/i }).closest('form'));

  expect(await screen.findByRole('status')).toHaveTextContent('Career profile saved successfully.');
  expect(mockPatchSection).toHaveBeenCalledWith({ section: 'basic', body: {} });
});

test('shows an error toast when saving the career profile fails', async () => {
  mockPatchSection.mockImplementation(() => ({
    unwrap: () => Promise.reject({ data: { error: { message: 'Profile update failed' } } })
  }));
  render(<Profile />);

  fireEvent.submit(screen.getByRole('button', { name: /save profile/i }).closest('form'));

  const alerts = await screen.findAllByRole('alert');
  expect(alerts.find((alert) => alert.classList.contains('fixed'))).toHaveTextContent('Profile update failed');
});

test('saves personal information, preferences, and links in one mutation', async () => {
  mockUpdateDetails.mockImplementation(() => ({ unwrap: () => Promise.resolve() }));
  render(<Profile />);

  fireEvent.click(screen.getByRole('button', { name: /save preferences and links/i }));

  expect(await screen.findByRole('status')).toHaveTextContent('Career preferences and links saved successfully.');
  expect(mockUpdateDetails).toHaveBeenCalledWith(expect.objectContaining({
    personalInformation: expect.any(Object),
    careerPreferences: expect.any(Object),
    links: expect.any(Object)
  }));
});
