import mongoose, { Schema, Document } from 'mongoose';

export interface ISnapshot extends Document {
  userId: mongoose.Types.ObjectId;
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  liquidAssets: number;
  investmentAssets: number;
  tangibleAssets: number;
  securedDebt: number;
  unsecuredDebt: number;
  createdAt: Date;
}

const SnapshotSchema: Schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  totalAssets: { type: Number, required: true },
  totalLiabilities: { type: Number, required: true },
  netWorth: { type: Number, required: true },
  liquidAssets: { type: Number, default: 0 },
  investmentAssets: { type: Number, default: 0 },
  tangibleAssets: { type: Number, default: 0 },
  securedDebt: { type: Number, default: 0 },
  unsecuredDebt: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

SnapshotSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model<ISnapshot>('Snapshot', SnapshotSchema);
