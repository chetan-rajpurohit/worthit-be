import mongoose, { Schema, Document } from 'mongoose';

export interface ILiability extends Document {
  userId: mongoose.Types.ObjectId;
  category: 'credit card' | 'bank loan' | 'personal loan' | 'emi';
  name: string;
  amount: number;
  interestRate: number;
  dateAdded: Date;
  lastUpdated: Date;
  // Category specific fields
  emiDetails?: {
    emiAmount: number;
    startDate: Date;
    endDate: Date;
    totalTenure: number;
    remainingTenure: number;
    principalRemaining: number;
    interestRate: number;
  };
  creditCardDetails?: {
    billingCycle: string;
    dueDate: Date;
    creditLimit: number;
  };
  bankLoanDetails?: {
    tenure: number;
    interestRate: number;
    disbursalDate: Date;
    maturityDate: Date;
  };
}

const LiabilitySchema: Schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  category: { 
    type: String, 
    required: true, 
    enum: ['credit card', 'bank loan', 'personal loan', 'emi'] 
  },
  name: { type: String, required: true },
  amount: { type: Number, required: true },
  interestRate: { type: Number, required: true },
  dateAdded: { type: Date, default: Date.now },
  lastUpdated: { type: Date, default: Date.now },
  emiDetails: {
    emiAmount: { type: Number },
    startDate: { type: Date },
    endDate: { type: Date },
    totalTenure: { type: Number },
    remainingTenure: { type: Number },
    principalRemaining: { type: Number },
    interestRate: { type: Number }
  },
  creditCardDetails: {
    billingCycle: { type: String },
    dueDate: { type: Date },
    creditLimit: { type: Number }
  },
  bankLoanDetails: {
    tenure: { type: Number },
    interestRate: { type: Number },
    disbursalDate: { type: Date },
    maturityDate: { type: Date }
  }
}, { timestamps: true });

LiabilitySchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model<ILiability>('Liability', LiabilitySchema);
