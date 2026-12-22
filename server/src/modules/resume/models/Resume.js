import mongoose from 'mongoose';

const parsedDataSchema = new mongoose.Schema({
  fullName: { type: String, trim: true, maxlength: 200 },
  contact: {
    email: { type: String, trim: true, maxlength: 320 },
    phone: { type: String, trim: true, maxlength: 50 },
    location: { type: String, trim: true, maxlength: 200 },
    links: [{ type: String, trim: true, maxlength: 2048 }]
  },
  professionalSummary: { type: String, trim: true, maxlength: 5000 },
  technicalSkills: [{ type: String, trim: true, maxlength: 100 }],
  softSkills: [{ type: String, trim: true, maxlength: 100 }],
  workExperience: [{
    company: { type: String, trim: true, maxlength: 200 },
    jobTitle: { type: String, trim: true, maxlength: 200 },
    startDate: String,
    endDate: String,
    description: { type: String, trim: true, maxlength: 5000 },
    evidence: { type: String, trim: true, maxlength: 1000 }
  }],
  education: [{
    institution: { type: String, trim: true, maxlength: 200 },
    degree: { type: String, trim: true, maxlength: 200 },
    fieldOfStudy: { type: String, trim: true, maxlength: 200 },
    startDate: String,
    endDate: String,
    evidence: { type: String, trim: true, maxlength: 1000 }
  }],
  projects: [{
    name: { type: String, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 5000 },
    technologies: [{ type: String, trim: true, maxlength: 100 }],
    evidence: { type: String, trim: true, maxlength: 1000 }
  }],
  certifications: [{ type: String, trim: true, maxlength: 200 }],
  achievements: [{ type: String, trim: true, maxlength: 1000 }],
  languages: [{ type: String, trim: true, maxlength: 100 }],
  needsReview: { type: Boolean, default: true }
}, { _id: false });

const resumeSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  originalName: { type: String, required: true, trim: true, maxlength: 255 },
  storageKey: { type: String, required: true, trim: true, maxlength: 512 },
  storageProvider: { type: String, enum: ['local', 's3'], required: true },
  extension: { type: String, enum: ['pdf', 'docx'], required: true },
  verifiedMimeType: { type: String, enum: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'], required: true },
  size: { type: Number, required: true, min: 1 },
  checksum: { type: String, required: true, match: /^[a-f0-9]{64}$/ },
  status: { type: String, enum: ['pending', 'uploaded', 'processing', 'completed', 'failed', 'deleting'], default: 'pending', required: true },
  extractionStatus: { type: String, enum: ['pending', 'processing', 'completed', 'failed', 'unsupported'], default: 'pending', required: true },
  parsingStatus: { type: String, enum: ['pending', 'processing', 'completed', 'failed', 'unavailable'], default: 'pending', required: true },
  extractedText: { type: String, default: '' },
  parsedData: parsedDataSchema,
  error: {
    code: { type: String, trim: true, maxlength: 100 },
    message: { type: String, trim: true, maxlength: 500 },
    retryable: Boolean
  },
  processingAttemptId: { type: String, trim: true, maxlength: 64 },
  processingVersion: { type: Number, default: 1, min: 1 },
  retryCount: { type: Number, default: 0, min: 0 },
  processingStartedAt: Date,
  processingCompletedAt: Date,
  processingFailedAt: Date
}, { timestamps: true });

resumeSchema.index({ userId: 1, createdAt: -1 }, { name: 'resume_owner_created' });
resumeSchema.index({ userId: 1, status: 1, createdAt: -1 }, { name: 'resume_owner_status' });
resumeSchema.index({ userId: 1, checksum: 1 }, { name: 'resume_owner_checksum' });
resumeSchema.index({ processingAttemptId: 1 }, { sparse: true, name: 'resume_processing_attempt' });

export const Resume = mongoose.models.Resume || mongoose.model('Resume', resumeSchema);
