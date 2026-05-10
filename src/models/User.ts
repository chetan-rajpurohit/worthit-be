import mongoose, { Schema, Document } from 'mongoose';
import bcrypt from 'bcrypt';

export interface IUser extends Document {
  name: string;
  email: string;
  password?: string;
  currency: string;
  numberFormat: 'indian' | 'international';
  dateFormat: string;
  avatar?: string;
  gender?: string;
  dateOfBirth?: string;
  profession?: string;
  monthlyIncome?: number;
  incomeCreditDate?: number;
  comparePassword(password: string): Promise<boolean>;
}

const UserSchema: Schema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  currency: { type: String, default: '₹' },
  numberFormat: { type: String, enum: ['indian', 'international'], default: 'indian' },
  dateFormat: { type: String, default: 'DD-MM-YYYY' },
  avatar: { type: String },
  gender: { type: String },
  dateOfBirth: { type: String },
  profession: { type: String },
  monthlyIncome: { type: Number },
  incomeCreditDate: { type: Number, default: 1 },
  targetMilestone: { type: Number, default: 1000000 },
  lastMilestoneReached: { type: Number, default: 0 }
}, { timestamps: true });

UserSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password as string, salt);
});

UserSchema.methods.comparePassword = async function(password: string) {
  return bcrypt.compare(password, this.password);
};

export default mongoose.model<IUser>('User', UserSchema);
