import mongoose, { Schema, Document } from 'mongoose';

export interface IAsset extends Document {
  userId: mongoose.Types.ObjectId;
  category: 'cash' | 'bank' | 'mutual fund' | 'shares' | 'sip' | 'physical metals' | 'loan given' | 'fixed deposit' | 'property' | 'crypto' | 'retirement' | 'collectibles' | 'insurance' | 'business';
  name: string;
  amount: number; // Always represents current value of the asset
  description?: string;
  status: 'active' | 'sold' | 'archived';
  isSIP: boolean;
  dateAdded: Date;
  lastUpdated: Date;

  bankDetails?: {
    accountType?: string; // Savings | Current | Salary
  };
  fdDetails?: {
    principalAmount?: number;
    interestRate?: number;   // % p.a.
    tenure?: string;         // e.g. "12 Months"
    startDate?: Date;
    maturityDate?: Date;
    maturityAmount?: number;
  };
  mutualFundDetails?: {
    units?: number;
    nav?: number;            // Current NAV per unit
    investedAmount?: number; // Total cost basis
    schemeCode?: string;     // AMFI scheme code for MFAPI lookups
  };
  shareDetails?: {
    ticker?: string;         // e.g. RELIANCE, TCS
    exchange?: 'NSE' | 'BSE';
    quantity?: number;
    avgBuyPrice?: number;    // Per share
    currentPrice?: number;   // Per share (current)
    investedAmount?: number; // qty × avgBuyPrice
  };
  sipDetails?: {
    frequency?: string;      // Monthly | Quarterly
    monthlyAmount?: number;
    startDate?: Date;
    investedAmount?: number; // Total invested so far
  };
  cryptoDetails?: {
    tokenName?: string;
    quantity?: number;
    investedValue?: number;
    purchaseDate?: Date;
  };
  metalDetails?: {
    metalType?: string;      // Gold | Silver | Platinum | Other
    weight?: number;         // In grams
    purityPercentage?: number;
    purchasePrice?: number;  // Total purchase cost
  };
  propertyDetails?: {
    propertyType?: 'land' | 'farmhouse' | 'farm' | 'independent house' | 'flat' | 'shop' | 'showroom' | 'other';
    size?: string;
    purchaseValue?: number;
  };
  retirementDetails?: {
    accountType?: string;    // EPF | PPF | NPS | Pension | Other
    annualContribution?: number;
  };
  businessDetails?: {
    ownershipPercentage?: number;
  };
  collectiblesDetails?: {
    itemCategory?: string;   // Art | Watch | Jewelry | Antique | Other
    purchaseValue?: number;
  };
  insuranceDetails?: {
    insuranceType?: string;  // Endowment | ULIP | Money-Back
    annualPremium?: number;
    sumAssured?: number;
    maturityDate?: Date;
  };
  loanDetails?: {
    interestRate?: number;
    dueDate?: Date;
    status?: 'pending' | 'partially-paid' | 'paid';
  };
}

const AssetSchema: Schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  category: {
    type: String,
    required: true,
    enum: ['cash', 'bank', 'mutual fund', 'shares', 'sip', 'physical metals', 'loan given', 'fixed deposit', 'property', 'crypto', 'retirement', 'collectibles', 'insurance', 'business']
  },
  name: { type: String, required: true },
  amount: { type: Number, required: true },
  description: { type: String },
  status: { type: String, enum: ['active', 'sold', 'archived'], default: 'active' },
  isSIP: { type: Boolean, default: false },
  dateAdded: { type: Date, default: Date.now },
  lastUpdated: { type: Date, default: Date.now },

  bankDetails: {
    accountType: { type: String },
  },
  fdDetails: {
    principalAmount: { type: Number },
    interestRate: { type: Number },
    tenure: { type: String },
    startDate: { type: Date },
    maturityDate: { type: Date },
    maturityAmount: { type: Number },
  },
  mutualFundDetails: {
    units: { type: Number },
    nav: { type: Number },
    investedAmount: { type: Number },
    schemeCode: { type: String },
  },
  shareDetails: {
    ticker: { type: String },
    exchange: { type: String, enum: ['NSE', 'BSE'] },
    quantity: { type: Number },
    avgBuyPrice: { type: Number },
    currentPrice: { type: Number },
    investedAmount: { type: Number },
  },
  sipDetails: {
    frequency: { type: String },
    monthlyAmount: { type: Number },
    startDate: { type: Date },
    investedAmount: { type: Number },
  },
  cryptoDetails: {
    tokenName: { type: String },
    quantity: { type: Number },
    investedValue: { type: Number },
    purchaseDate: { type: Date },
  },
  metalDetails: {
    metalType: { type: String },
    weight: { type: Number },
    purityPercentage: { type: Number },
    purchasePrice: { type: Number },
  },
  propertyDetails: {
    propertyType: {
      type: String,
      enum: ['land', 'farmhouse', 'farm', 'independent house', 'flat', 'shop', 'showroom', 'other']
    },
    size: { type: String },
    purchaseValue: { type: Number },
  },
  retirementDetails: {
    accountType: { type: String },
    annualContribution: { type: Number },
  },
  businessDetails: {
    ownershipPercentage: { type: Number },
  },
  collectiblesDetails: {
    itemCategory: { type: String },
    purchaseValue: { type: Number },
  },
  insuranceDetails: {
    insuranceType: { type: String },
    annualPremium: { type: Number },
    sumAssured: { type: Number },
    maturityDate: { type: Date },
  },
  loanDetails: {
    interestRate: { type: Number },
    dueDate: { type: Date },
    status: { type: String, enum: ['pending', 'partially-paid', 'paid'], default: 'pending' },
  },
}, { timestamps: true });

AssetSchema.index({ userId: 1, createdAt: -1 });
AssetSchema.index({ userId: 1, category: 1 });

export default mongoose.model<IAsset>('Asset', AssetSchema);
