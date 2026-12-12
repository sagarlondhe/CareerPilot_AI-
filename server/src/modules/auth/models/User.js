import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 100
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    maxlength: 254
  },
  passwordHash: {
    type: String,
    required: true,
    select: false
  },
  role: {
    type: String,
    enum: ['candidate', 'admin'],
    default: 'candidate',
    required: true
  },
  isActive: {
    type: Boolean,
    default: true,
    required: true
  }
}, {
  timestamps: true,
  toJSON: {
    transform(_document, result) {
      delete result.passwordHash;
      delete result.__v;
      return result;
    }
  },
  toObject: {
    transform(_document, result) {
      delete result.passwordHash;
      delete result.__v;
      return result;
    }
  }
});

userSchema.index({ email: 1 }, { unique: true, name: 'user_email_unique' });

export const User = mongoose.models.User || mongoose.model('User', userSchema);
