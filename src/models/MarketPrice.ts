import mongoose, { Schema, Document } from 'mongoose';

export interface IMarketPrice extends Document {
  symbol: string;
  type: 'crypto' | 'stock' | 'mf';
  name: string;
  priceINR: number;
  priceBase: number;
  exchange?: string;
  date: string;
  fetchedAt: Date;
}

const MarketPriceSchema = new Schema<IMarketPrice>({
  symbol:    { type: String, required: true },
  type:      { type: String, enum: ['crypto', 'stock', 'mf'], required: true },
  name:      { type: String, required: true },
  priceINR:  { type: Number, required: true },
  priceBase: { type: Number, required: true },
  exchange:  { type: String },
  date:      { type: String, required: true },
  fetchedAt: { type: Date, default: Date.now },
});

MarketPriceSchema.index({ symbol: 1, type: 1 }, { unique: true });

export default mongoose.model<IMarketPrice>('MarketPrice', MarketPriceSchema);
