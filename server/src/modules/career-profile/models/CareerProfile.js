import mongoose from 'mongoose';

const dateSchema = {
  type: Date,
  validate: {
    validator(value) {
      return value == null || !Number.isNaN(value.getTime());
    },
    message: 'Date must be valid'
  }
};

const educationSchema = new mongoose.Schema({
  institution: { type: String, required: true, trim: true, maxlength: 200 },
  degree: { type: String, trim: true, maxlength: 200 },
  fieldOfStudy: { type: String, trim: true, maxlength: 200 },
  startDate: dateSchema,
  endDate: dateSchema,
  isCurrentlyStudying: { type: Boolean, default: false },
  grade: { type: String, trim: true, maxlength: 100 },
  gradeType: { type: String, trim: true, maxlength: 50 },
  description: { type: String, trim: true, maxlength: 3000 },
  location: { type: String, trim: true, maxlength: 200 }
}, { timestamps: false });

const experienceSchema = new mongoose.Schema({
  company: { type: String, required: true, trim: true, maxlength: 200 },
  jobTitle: { type: String, required: true, trim: true, maxlength: 200 },
  employmentType: { type: String, trim: true, maxlength: 50 },
  location: { type: String, trim: true, maxlength: 200 },
  workMode: { type: String, trim: true, maxlength: 50 },
  startDate: dateSchema,
  endDate: dateSchema,
  isCurrentlyWorking: { type: Boolean, default: false },
  description: { type: String, trim: true, maxlength: 3000 },
  responsibilities: [{ type: String, trim: true, maxlength: 500 }],
  achievements: [{ type: String, trim: true, maxlength: 500 }],
  technologiesUsed: [{ type: String, trim: true, maxlength: 100 }]
}, { timestamps: false });

const skillSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  category: { type: String, trim: true, maxlength: 50 },
  proficiencyLevel: { type: String, trim: true, maxlength: 50 },
  yearsOfExperience: { type: Number, min: 0, max: 80 },
  lastUsed: { type: Date },
  description: { type: String, trim: true, maxlength: 1000 }
}, { timestamps: false });

const projectSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 200 },
  role: { type: String, trim: true, maxlength: 200 },
  description: { type: String, trim: true, maxlength: 3000 },
  startDate: dateSchema,
  endDate: dateSchema,
  isCurrentlyWorking: { type: Boolean, default: false },
  technologiesUsed: [{ type: String, trim: true, maxlength: 100 }],
  projectUrl: { type: String, trim: true, maxlength: 2048 },
  repositoryUrl: { type: String, trim: true, maxlength: 2048 },
  achievements: [{ type: String, trim: true, maxlength: 500 }]
}, { timestamps: false });

const certificationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 200 },
  issuingOrganization: { type: String, trim: true, maxlength: 200 },
  issueDate: dateSchema,
  expirationDate: dateSchema,
  doesNotExpire: { type: Boolean, default: false },
  credentialId: { type: String, trim: true, maxlength: 200 },
  credentialUrl: { type: String, trim: true, maxlength: 2048 }
}, { timestamps: false });

const achievementSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 },
  issuer: { type: String, trim: true, maxlength: 200 },
  date: dateSchema,
  description: { type: String, trim: true, maxlength: 3000 }
}, { timestamps: false });

const careerProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  headline: { type: String, trim: true, maxlength: 300 },
  professionalSummary: { type: String, trim: true, maxlength: 5000 },
  currentJobTitle: { type: String, trim: true, maxlength: 200 },
  currentCompany: { type: String, trim: true, maxlength: 200 },
  totalExperienceMonths: { type: Number, min: 0, max: 1000 },
  personalInformation: {
    location: { type: String, trim: true, maxlength: 200 },
    phoneNumber: { type: String, trim: true, maxlength: 50 }
  },
  careerPreferences: {
    desiredJobTitles: [{ type: String, trim: true, maxlength: 200 }],
    preferredIndustries: [{ type: String, trim: true, maxlength: 200 }],
    preferredEmploymentTypes: [{ type: String, trim: true, maxlength: 50 }],
    preferredWorkModes: [{ type: String, trim: true, maxlength: 50 }],
    preferredSalaryRange: {
      minimum: { type: Number, min: 0 },
      maximum: { type: Number, min: 0 },
      currency: { type: String, trim: true, uppercase: true, maxlength: 3 }
    },
    willingToRelocate: Boolean,
    noticePeriod: { type: String, trim: true, maxlength: 100 },
    careerObjective: { type: String, trim: true, maxlength: 3000 }
  },
  education: [educationSchema],
  workExperience: [experienceSchema],
  technicalSkills: [skillSchema],
  softSkills: [skillSchema],
  projects: [projectSchema],
  certifications: [certificationSchema],
  achievements: [achievementSchema],
  links: {
    preferredLocations: [{ type: String, trim: true, maxlength: 200 }],
    portfolioUrl: { type: String, trim: true, maxlength: 2048 },
    linkedinUrl: { type: String, trim: true, maxlength: 2048 },
    githubUrl: { type: String, trim: true, maxlength: 2048 },
    personalWebsite: { type: String, trim: true, maxlength: 2048 }
  },
  completion: {
    percentage: { type: Number, min: 0, max: 100, default: 0 },
    completedSections: [{ type: String }],
    missingSections: [{ type: String }]
  }
}, { timestamps: true });

careerProfileSchema.index({ userId: 1 }, { unique: true, name: 'career_profile_user_unique' });

export const CareerProfile = mongoose.models.CareerProfile || mongoose.model('CareerProfile', careerProfileSchema);
