import { AppError } from '../../middleware/errorHandler.js';
import { careerProfileRepository } from './career-profile.repository.js';

const collectionSections = new Set([
  'education', 'workExperience', 'technicalSkills', 'softSkills',
  'projects', 'certifications', 'achievements'
]);

function dateFields(fields) {
  const copy = structuredClone(fields);
  const visit = (value) => {
    if (Array.isArray(value)) value.forEach(visit);
    if (!value || typeof value !== 'object') return;
    for (const [key, entry] of Object.entries(value)) {
      if (/Date$/.test(key) && typeof entry === 'string' && entry) {
        value[key] = /^\d{4}-\d{2}-\d{2}$/.test(entry)
          ? new Date(`${entry}T00:00:00.000Z`)
          : new Date(entry);
      } else {
        visit(entry);
      }
    }
  };
  visit(copy);
  return copy;
}

function validateDateStates(fields) {
  for (const entry of fields.workExperience || []) {
    if (entry.isCurrentlyWorking && entry.endDate) {
      throw new AppError(400, 'VALIDATION_ERROR', 'A current role cannot have an end date');
    }
  }
  for (const entry of fields.education || []) {
    if (entry.isCurrentlyStudying && entry.endDate) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Current study cannot have an end date');
    }
  }
  for (const section of ['workExperience', 'education', 'projects']) {
    for (const entry of fields[section] || []) {
      if (entry.startDate && entry.endDate
        && new Date(entry.endDate).getTime() < new Date(entry.startDate).getTime()) {
        throw new AppError(400, 'VALIDATION_ERROR', 'The end date cannot be before the start date');
      }
    }
  }
  if (fields.certifications) {
    for (const entry of fields.certifications) {
      if (entry.doesNotExpire && entry.expirationDate) {
        throw new AppError(400, 'VALIDATION_ERROR', 'A non-expiring certification cannot have an expiration date');
      }
    }
  }
}

function validateSalaryRange(fields) {
  const range = fields.careerPreferences?.preferredSalaryRange
    || fields.preferredSalaryRange;
  if (range?.minimum != null && range?.maximum != null && range.maximum < range.minimum) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Maximum salary cannot be below minimum salary');
  }
}

function validateMergedSalaryRange(existingRange, updateRange) {
  if (!updateRange) return;
  const merged = { ...(existingRange?.toObject?.() || existingRange || {}), ...updateRange };
  validateSalaryRange({ preferredSalaryRange: merged });
}

function calculateCompletion(profile) {
  const meaningfulEntries = (entries, primaryFields) => {
    if (!Array.isArray(entries)) return false;
    return entries.some((entry) => primaryFields.some((field) => (
      typeof entry?.[field] === 'string' && entry[field].trim().length > 0
    )));
  };
  const checks = [
    ['basic', Boolean(profile.headline && profile.professionalSummary)],
    ['preferences', Boolean(profile.careerPreferences?.careerObjective || profile.careerPreferences?.desiredJobTitles?.length)],
    ['personal', Boolean(profile.personalInformation?.location)],
    ['education', meaningfulEntries(profile.education, ['institution', 'degree', 'fieldOfStudy'])],
    ['experience', meaningfulEntries(profile.workExperience, ['company', 'jobTitle'])],
    ['technicalSkills', meaningfulEntries(profile.technicalSkills, ['name'])],
    ['softSkills', meaningfulEntries(profile.softSkills, ['name'])],
    ['projects', meaningfulEntries(profile.projects, ['name'])],
    ['certifications', meaningfulEntries(profile.certifications, ['name'])],
    ['achievements', meaningfulEntries(profile.achievements, ['title'])],
    ['links', Boolean(profile.links?.portfolioUrl || profile.links?.linkedinUrl || profile.links?.githubUrl)]
  ];
  const completedSections = checks.filter(([, complete]) => complete).map(([name]) => name);
  const missingSections = checks.filter(([, complete]) => !complete).map(([name]) => name);
  const percentage = Math.round((completedSections.length / checks.length) * 100);
  return { percentage, completedSections, missingSections };
}

function profileResponse(profile) {
  if (!profile) return null;
  const plain = typeof profile.toObject === 'function' ? profile.toObject() : profile;
  const body = { ...plain };
  delete body.userId;
  delete body.__v;
  body.completion = calculateCompletion(body);
  return body;
}

function assertNoDuplicateSkills(entries) {
  const names = new Set();
  for (const entry of entries || []) {
    const name = typeof entry?.name === 'string' ? entry.name.trim().toLowerCase() : '';
    if (!name) continue;
    if (names.has(name)) {
      throw new AppError(409, 'DUPLICATE_SKILL', 'A skill with this name already exists');
    }
    names.add(name);
  }
}

function normalizeProfileSkills(fields) {
  const normalized = structuredClone(fields);
  for (const section of ['technicalSkills', 'softSkills']) {
    if (Array.isArray(normalized[section])) {
      normalized[section] = normalized[section].map((skill) => ({
        ...skill,
        name: skill.name.trim()
      }));
      assertNoDuplicateSkills(normalized[section]);
    }
  }
  return normalized;
}

export function createCareerProfileService(repository = careerProfileRepository) {
  function assertCurrentState(profileFields) {
    validateDateStates(profileFields);
    validateSalaryRange(profileFields);
  }

  return {
    async get(userId) {
      const profile = await repository.findByUserId(userId);
      return profileResponse(profile);
    },

    async create(userId, body) {
      const fields = normalizeProfileSkills(dateFields(body));
      assertCurrentState(fields);
      const existing = await repository.findByUserId(userId);
      if (existing) throw new AppError(409, 'PROFILE_ALREADY_EXISTS', 'A career profile already exists');
      try {
        const profile = await repository.create(userId, fields);
        return profileResponse(profile);
      } catch (error) {
        if (error?.code === 11000) {
          throw new AppError(409, 'PROFILE_ALREADY_EXISTS', 'A career profile already exists');
        }
        throw error;
      }
    },

    async replace(userId, body) {
      const fields = normalizeProfileSkills(dateFields(body));
      assertCurrentState(fields);
      const profile = await repository.replace(userId, fields);
      return profileResponse(profile);
    },

    async updateSection(userId, section, body) {
      const fields = dateFields(body);
      const sectionName = section === 'basic'
        ? 'basic'
        : section === 'personal'
          ? 'personalInformation'
          : section === 'preferences'
            ? 'careerPreferences'
            : section === 'experience'
              ? 'workExperience'
              : section === 'technical-skills'
                ? 'technicalSkills'
                : section === 'soft-skills'
                  ? 'softSkills'
                  : section;
      const sectionFields = sectionName === 'basic' ? fields : { [sectionName]: fields };
      assertCurrentState(sectionFields);
      validateSalaryRange(sectionFields);
      if (sectionName === 'technicalSkills' || sectionName === 'softSkills') {
        assertNoDuplicateSkills(fields);
        fields.forEach((skill) => {
          skill.name = skill.name.trim();
        });
      }
      if (sectionName === 'careerPreferences' && fields.preferredSalaryRange) {
        const existing = await repository.findByUserId(userId);
        validateMergedSalaryRange(
          existing?.careerPreferences?.preferredSalaryRange,
          fields.preferredSalaryRange
        );
      }
      const profile = await repository.updateSection(userId, sectionName, fields);
      return profileResponse(profile);
    },

    async updateDetails(userId, body) {
      const fields = dateFields(body);
      assertCurrentState(fields);
      if (fields.careerPreferences?.preferredSalaryRange) {
        const existing = await repository.findByUserId(userId);
        validateMergedSalaryRange(
          existing?.careerPreferences?.preferredSalaryRange,
          fields.careerPreferences.preferredSalaryRange
        );
      }
      const profile = await repository.updateDetails(userId, fields);
      return profileResponse(profile);
    },

    async addEntry(userId, section, body) {
      if (!collectionSections.has(section)) throw new AppError(400, 'VALIDATION_ERROR', 'Unsupported profile collection');
      const fields = dateFields(body);
      const sectionFields = { [section]: [fields] };
      assertCurrentState(sectionFields);
      if (section === 'technicalSkills' || section === 'softSkills') {
        fields.name = fields.name.trim();
        try {
          const profile = await repository.addSkill(userId, section, fields);
          if (!profile) throw new AppError(409, 'DUPLICATE_SKILL', 'A skill with this name already exists');
          const plain = profileResponse(profile);
          return { profile: plain, entry: plain?.[section]?.at(-1) || null };
        } catch (error) {
          if (error?.code === 11000) {
            throw new AppError(409, 'DUPLICATE_SKILL', 'A skill with this name already exists');
          }
          throw error;
        }
      }
      const profile = await repository.addEntry(userId, section, fields);
      const plain = profileResponse(profile);
      const entry = plain?.[section]?.at(-1) || null;
      return { profile: plain, entry };
    },

    async removeEntry(userId, section, entryId) {
      if (!collectionSections.has(section)) throw new AppError(400, 'VALIDATION_ERROR', 'Unsupported profile collection');
      const profile = await repository.removeEntry(userId, section, entryId);
      if (!profile) throw new AppError(404, 'ENTRY_NOT_FOUND', 'Profile entry not found');
      return profileResponse(profile);
    }
  };
}

export const careerProfileService = createCareerProfileService();
