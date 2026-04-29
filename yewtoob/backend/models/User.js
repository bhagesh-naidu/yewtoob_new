// models/User.js — User schema
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 8,
    },
    avatar: {
      type: String,
      default: '', // URL to avatar image
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    status: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
    },
    lastLogin: {
      type: Date,
      default: null,
    },
    subscriberCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

/**
 * Password strength validation — runs before save.
 * Requirements:
 *   - At least 8 characters
 *   - At least one uppercase letter (A-Z)
 *   - At least one lowercase letter (a-z)
 *   - At least one digit (0-9)
 *   - At least one special character (!@#$%^&*()_+-=[]{}|;:'",.<>?/`~)
 */
userSchema.pre('validate', function (next) {
  if (!this.isModified('password')) return next();

  const pw = this.password;

  if (pw.length < 8) {
    this.invalidate('password', 'Password must be at least 8 characters long');
  }
  if (!/[A-Z]/.test(pw)) {
    this.invalidate('password', 'Password must contain at least one uppercase letter');
  }
  if (!/[a-z]/.test(pw)) {
    this.invalidate('password', 'Password must contain at least one lowercase letter');
  }
  if (!/[0-9]/.test(pw)) {
    this.invalidate('password', 'Password must contain at least one number');
  }
  if (!/[!@#$%^&*()_+\-=\[\]{}|;:'",.<>?/`~]/.test(pw)) {
    this.invalidate('password', 'Password must contain at least one special character');
  }

  next();
});

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password helper
userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Never return password in JSON
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
