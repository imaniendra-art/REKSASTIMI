import { Schema, model, models, type Model } from "mongoose";

export interface CounterDocument {
  _id: string;
  seq: number;
}

const counterSchema = new Schema<CounterDocument>(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  { versionKey: false }
);

export const Counter =
  (models.Counter as Model<CounterDocument> | undefined) ??
  model<CounterDocument>("Counter", counterSchema);

export async function getNextSequence(key: string): Promise<number> {
  const result = await Counter.findOneAndUpdate(
    { _id: key },
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  ).lean();

  return result ? result.seq : 1;
}

export async function generateNextCertificateNumber(date: Date = new Date()): Promise<string> {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const counterKey = `REKSA-LMS-${year}-${month}`;
  const seq = await getNextSequence(counterKey);
  const nomorUrutStr = String(seq).padStart(4, "0");
  return `REKSA-LMS/${year}/${month}/${nomorUrutStr}`;
}
