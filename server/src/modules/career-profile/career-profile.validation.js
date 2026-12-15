import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i);
const dateSchema = z.union([z.iso.date(), z.iso.datetime({ offset: true })]).optional();
const urlSchema = z.string().trim().url().max(2048).or(z.literal('')).optional();

export const createProfileSchema = z.object({
  headline: z.string().trim().max(300).optional(),
  professionalSummary: z.string().trim().max(5000).optional(),
  currentJobTitle: z.string().trim().max(200).optional(),
  currentCompany: z.string().trim().max(200).optional(),
  totalExperienceMonths: z.number().int().min(0).max(1000).optional(),
  personalInformation: z.object({
    location: z.string().trim().max(200).optional(),
    phoneNumber: z.string().trim().max(50).optional()
  }).strict().optional(),
  careerPreferences: z.object({
    desiredJobTitles: z.array(z.string().trim().max(200)).max(20).optional(),
    preferredIndustries: z.array(z.string().trim().max(200)).max(20).optional(),
    preferredEmploymentTypes: z.array(z.string().trim().max(50)).max(20).optional(),
    preferredWorkModes: z.array(z.string().trim().max(50)).max(20).optional(),
    preferredSalaryRange: z.object({
      minimum: z.number().min(0).nullable().optional(),
      maximum: z.number().min(0).nullable().optional(),
      currency: z.string().trim().length(3).nullable().optional()
    }).strict().optional(),
    willingToRelocate: z.boolean().optional(),
    noticePeriod: z.string().trim().max(100).optional(),
    careerObjective: z.string().trim().max(3000).optional()
  }).strict().optional().superRefine((preferences, ctx) => {
    if (!preferences) return;
    const range = preferences.preferredSalaryRange;
    if (range?.minimum != null && range?.maximum != null && range.maximum < range.minimum) {
      ctx.addIssue({
        code: 'custom',
        path: ['preferredSalaryRange', 'maximum'],
        message: 'Maximum salary cannot be below minimum salary'
      });
    }
  }),
  education: z.array(z.record(z.string(), z.unknown())).optional(),
  workExperience: z.array(z.record(z.string(), z.unknown())).optional(),
  technicalSkills: z.array(z.record(z.string(), z.unknown())).optional(),
  softSkills: z.array(z.record(z.string(), z.unknown())).optional(),
  projects: z.array(z.record(z.string(), z.unknown())).optional(),
  certifications: z.array(z.record(z.string(), z.unknown())).optional(),
  achievements: z.array(z.record(z.string(), z.unknown())).optional(),
  links: z.object({
    preferredLocations: z.array(z.string().trim().max(200)).max(30).optional(),
    portfolioUrl: urlSchema,
    linkedinUrl: urlSchema,
    githubUrl: urlSchema,
    personalWebsite: urlSchema
  }).strict().optional()
}).strict().superRefine((body, ctx) => {
  const sections = [
    ['education', educationSchema],
    ['workExperience', experienceSchema],
    ['technicalSkills', skillSchema],
    ['softSkills', skillSchema],
    ['projects', projectSchema],
    ['certifications', certificationSchema],
    ['achievements', achievementSchema]
  ];
  for (const [sectionName, schema] of sections) {
    const entries = body[sectionName];
    if (!Array.isArray(entries)) continue;
    entries.forEach((entry, index) => {
      const result = schema.safeParse(entry);
      if (result.success) return;
      for (const issue of result.error.issues) {
        ctx.addIssue({
          code: 'custom',
          path: [sectionName, index, ...issue.path],
          message: issue.message
        });
      }
    });
  }
});

export const updateProfileSchema = createProfileSchema;

export const educationSchema = z.object({
  _id: objectIdSchema.optional(),
  institution: z.string().trim().min(1).max(200),
  degree: z.string().trim().max(200).optional(),
  fieldOfStudy: z.string().trim().max(200).optional(),
  startDate: dateSchema,
  endDate: dateSchema,
  isCurrentlyStudying: z.boolean().optional(),
  grade: z.string().trim().max(100).optional(),
  gradeType: z.string().trim().max(50).optional(),
  description: z.string().trim().max(3000).optional(),
  location: z.string().trim().max(200).optional()
}).strict().superRefine((entry, ctx) => {
  if (entry.isCurrentlyStudying && entry.endDate) ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'Current study cannot have an end date' });
  if (entry.startDate && entry.endDate && entry.endDate < entry.startDate) ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'The end date cannot be before the start date' });
});

export const experienceSchema = z.object({
  _id: objectIdSchema.optional(),
  company: z.string().trim().min(1).max(200),
  jobTitle: z.string().trim().min(1).max(200),
  employmentType: z.string().trim().max(50).optional(),
  location: z.string().trim().max(200).optional(),
  workMode: z.string().trim().max(50).optional(),
  startDate: dateSchema,
  endDate: dateSchema,
  isCurrentlyWorking: z.boolean().optional(),
  description: z.string().trim().max(3000).optional(),
  responsibilities: z.array(z.string().trim().max(500)).max(50).optional(),
  achievements: z.array(z.string().trim().max(500)).max(50).optional(),
  technologiesUsed: z.array(z.string().trim().max(100)).max(100).optional()
}).strict().superRefine((entry, ctx) => {
  if (entry.isCurrentlyWorking && entry.endDate) ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'A current role cannot have an end date' });
  if (entry.startDate && entry.endDate && entry.endDate < entry.startDate) ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'The end date cannot be before the start date' });
});

export const skillSchema = z.object({
  _id: objectIdSchema.optional(),
  name: z.string().trim().min(1).max(100),
  category: z.string().trim().max(50).optional(),
  proficiencyLevel: z.enum(['beginner', 'intermediate', 'advanced', 'expert']).optional(),
  yearsOfExperience: z.number().min(0).max(80).optional(),
  lastUsed: dateSchema,
  description: z.string().trim().max(1000).optional()
}).strict();

export const projectSchema = z.object({
  _id: objectIdSchema.optional(),
  name: z.string().trim().min(1).max(200),
  role: z.string().trim().max(200).optional(),
  description: z.string().trim().max(3000).optional(),
  startDate: dateSchema,
  endDate: dateSchema,
  isCurrentlyWorking: z.boolean().optional(),
  technologiesUsed: z.array(z.string().trim().max(100)).max(100).optional(),
  projectUrl: urlSchema,
  repositoryUrl: urlSchema,
  achievements: z.array(z.string().trim().max(500)).max(50).optional()
}).strict().superRefine((entry, ctx) => {
  if (entry.isCurrentlyWorking && entry.endDate) ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'A current project cannot have an end date' });
  if (entry.startDate && entry.endDate && entry.endDate < entry.startDate) ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'The end date cannot be before the start date' });
});

export const certificationSchema = z.object({
  _id: objectIdSchema.optional(),
  name: z.string().trim().min(1).max(200),
  issuingOrganization: z.string().trim().max(200).optional(),
  issueDate: dateSchema,
  expirationDate: dateSchema,
  doesNotExpire: z.boolean().optional(),
  credentialId: z.string().trim().max(200).optional(),
  credentialUrl: urlSchema
}).strict().superRefine((entry, ctx) => {
  if (entry.doesNotExpire && entry.expirationDate) ctx.addIssue({ code: 'custom', path: ['expirationDate'], message: 'A non-expiring certification cannot have an expiration date' });
});

export const achievementSchema = z.object({
  _id: objectIdSchema.optional(),
  title: z.string().trim().min(1).max(200),
  issuer: z.string().trim().max(200).optional(),
  date: dateSchema,
  description: z.string().trim().max(3000).optional()
}).strict();

export const sectionSchemas = {
  basic: z.object({
    headline: z.string().trim().max(300).optional(),
    professionalSummary: z.string().trim().max(5000).optional(),
    currentJobTitle: z.string().trim().max(200).optional(),
    currentCompany: z.string().trim().max(200).optional(),
    totalExperienceMonths: z.number().int().min(0).max(1000).optional()
  }).strict(),
  preferences: createProfileSchema.shape.careerPreferences,
  personal: createProfileSchema.shape.personalInformation,
  links: createProfileSchema.shape.links,
  education: z.array(educationSchema).max(50),
  experience: z.array(experienceSchema).max(50),
  technicalSkills: z.array(skillSchema).max(200),
  softSkills: z.array(skillSchema).max(200),
  projects: z.array(projectSchema).max(100),
  certifications: z.array(certificationSchema).max(100),
  achievements: z.array(achievementSchema).max(100)
};

export const profileDetailsSchema = z.object({
  personalInformation: createProfileSchema.shape.personalInformation.optional(),
  careerPreferences: createProfileSchema.shape.careerPreferences.optional(),
  links: createProfileSchema.shape.links.optional()
}).strict().refine((fields) => Object.keys(fields).length > 0, {
  message: 'At least one details section is required'
});

export const entryIdSchema = z.object({ entryId: objectIdSchema }).strict();
