import { describe, expect, test, vi } from 'vitest';
import { createCareerProfileService } from './career-profile.service.js';
import { updateProfileSchema } from './career-profile.validation.js';

describe('career profile service', () => {
  test('creates a profile for the authenticated user and calculates completion', async () => {
    const repository = {
      findByUserId: vi.fn(async () => null),
      create: vi.fn(async (userId, fields) => ({ userId, ...fields }))
    };
    const service = createCareerProfileService(repository);

    const profile = await service.create('507f1f77bcf86cd799439011', {
      headline: 'Backend Engineer',
      professionalSummary: 'Builds reliable services.',
      technicalSkills: [{ name: 'Node.js', proficiencyLevel: 'advanced' }]
    });

    expect(repository.create).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
      expect.objectContaining({ headline: 'Backend Engineer' })
    );
    expect(profile.completion.percentage).toBeGreaterThan(0);
    expect(profile).not.toHaveProperty('userId');
  });

  test('rejects contradictory current work state', async () => {
    const service = createCareerProfileService({
      findByUserId: vi.fn(async () => null),
      create: vi.fn()
    });

    await expect(service.replace('507f1f77bcf86cd799439011', {
      workExperience: [{
        company: 'Example',
        jobTitle: 'Engineer',
        isCurrentlyWorking: true,
        endDate: '2026-12-12'
      }]
    })).rejects.toMatchObject({ statusCode: 400, code: 'VALIDATION_ERROR' });
  });

  test('removes only a profile entry selected by ID', async () => {
    const entryId = '507f1f77bcf86cd799439012';
    const repository = {
      removeEntry: vi.fn(async (userId, section, id) => ({
        userId,
        technicalSkills: [{ _id: '507f1f77bcf86cd799439013', name: 'Keep' }],
        _requested: id,
        _section: section
      }))
    };
    const service = createCareerProfileService(repository);
    const profile = await service.removeEntry('507f1f77bcf86cd799439011', 'technicalSkills', entryId);

    expect(repository.removeEntry).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
      'technicalSkills',
      entryId
    );
    expect(profile.technicalSkills).toHaveLength(1);
  });

  test('returns 0 completion for no profile and 100 for a fully completed profile', async () => {
    const repository = {
      findByUserId: vi.fn(async () => null),
      replace: vi.fn(async (_userId, fields) => ({ ...fields }))
    };
    const service = createCareerProfileService(repository);

    expect(await service.get('507f1f77bcf86cd799439011')).toBeNull();

    const complete = await service.replace('507f1f77bcf86cd799439011', {
      headline: 'Engineer',
      professionalSummary: 'Experienced engineer',
      careerPreferences: { careerObjective: 'Grow', desiredJobTitles: ['Engineer'] },
      personalInformation: { location: 'Pune' },
      education: [{ institution: 'University', degree: 'Bachelors' }],
      workExperience: [{ company: 'Example', jobTitle: 'Engineer' }],
      technicalSkills: [{ name: 'JavaScript' }],
      softSkills: [{ name: 'Communication' }],
      projects: [{ name: 'CareerPilot' }],
      certifications: [{ name: 'Cloud' }],
      achievements: [{ title: 'Award' }],
      links: { portfolioUrl: 'https://example.com' }
    });

    expect(complete.completion.percentage).toBe(100);
  });

  test('rejects duplicate skills in a section update', async () => {
    const service = createCareerProfileService({
      updateSection: vi.fn()
    });

    await expect(service.updateSection('507f1f77bcf86cd799439011', 'technical-skills', [
      { name: 'JavaScript' },
      { name: 'javascript' }
    ])).rejects.toMatchObject({ statusCode: 409, code: 'DUPLICATE_SKILL' });
  });

  test('rejects duplicate skills on create and replacement', async () => {
    const repository = {
      findByUserId: vi.fn(async () => null),
      create: vi.fn(),
      replace: vi.fn()
    };
    const service = createCareerProfileService(repository);
    const duplicateSkills = {
      technicalSkills: [{ name: 'React' }, { name: ' react ' }]
    };

    await expect(service.create('507f1f77bcf86cd799439011', duplicateSkills))
      .rejects.toMatchObject({ statusCode: 409, code: 'DUPLICATE_SKILL' });
    await expect(service.replace('507f1f77bcf86cd799439011', duplicateSkills))
      .rejects.toMatchObject({ statusCode: 409, code: 'DUPLICATE_SKILL' });
    expect(repository.create).not.toHaveBeenCalled();
    expect(repository.replace).not.toHaveBeenCalled();
  });

  test('rejects salary maximum below minimum', async () => {
    const service = createCareerProfileService({
      updateSection: vi.fn()
    });

    await expect(service.updateSection('507f1f77bcf86cd799439011', 'preferences', {
      preferredSalaryRange: { minimum: 100000, maximum: 80000, currency: 'USD' }
    })).rejects.toMatchObject({ statusCode: 400 });
  });

  test('validates partial salary updates against the saved range', async () => {
    const repository = {
      findByUserId: vi.fn(async () => ({
        careerPreferences: { preferredSalaryRange: { minimum: 50000, maximum: 80000, currency: 'USD' } }
      })),
      updateSection: vi.fn()
    };
    const service = createCareerProfileService(repository);

    await expect(service.updateSection('507f1f77bcf86cd799439011', 'preferences', {
      preferredSalaryRange: { minimum: 90000 }
    })).rejects.toMatchObject({ statusCode: 400 });
    expect(repository.updateSection).not.toHaveBeenCalled();
  });

  test('returns an entry-specific not-found error when deletion matches no entry', async () => {
    const service = createCareerProfileService({
      removeEntry: vi.fn(async () => null)
    });

    await expect(service.removeEntry(
      '507f1f77bcf86cd799439011',
      'education',
      '507f1f77bcf86cd799439012'
    )).rejects.toMatchObject({ statusCode: 404, code: 'ENTRY_NOT_FOUND' });
  });

  test('accepts ISO timestamps in full profile updates and preserves their date', async () => {
    const body = {
      headline: 'MERN Stack Developer',
      professionalSummary: 'Builds web applications.',
      workExperience: [{
        company: 'Freelance',
        jobTitle: 'Developer',
        startDate: '2026-05-01T00:00:00.000Z',
        isCurrentlyWorking: true
      }]
    };
    const validation = updateProfileSchema.safeParse(body);
    expect(validation.success).toBe(true);

    const repository = {
      replace: vi.fn(async (_userId, fields) => fields)
    };
    const service = createCareerProfileService(repository);
    const profile = await service.replace('507f1f77bcf86cd799439011', validation.data);

    expect(repository.replace.mock.calls[0][1].workExperience[0].startDate)
      .toEqual(new Date('2026-05-01T00:00:00.000Z'));
    expect(profile.workExperience[0].startDate).toEqual(new Date('2026-05-01T00:00:00.000Z'));
  });
});
