import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const klasterSchema = new Schema(
  {
    namaKlaster: {
      type: String,
      required: true,
      trim: true
    },
    deskripsi: {
      type: String,
      trim: true,
      default: ""
    },
    lmsDeskripsi: {
      type: String,
      trim: true,
      default: ""
    },
    lmsVideos: {
      type: [String],
      default: []
    },
    lmsDocuments: {
      type: [{
        title: String,
        url: String
      }],
      default: []
    },
    gradeBooster: {
      type: Boolean,
      default: false
    },
    kkmScore: {
      type: Number,
      default: 70,
      min: 0,
      max: 100
    },
    maxAttempts: {
      type: Number,
      default: 2,
      min: 1,
      max: 5
    },
    examDurationMinutes: {
      type: Number,
      default: null
    },
    learningMaterials: {
      type: [{
        title: { type: String, trim: true, default: "" },
        description: { type: String, trim: true, default: "" },
        videoUrl: { type: String, trim: true, default: "" },
        pdfUrl: { type: String, trim: true, default: "" },
        pdfSourceType: { type: String, enum: ["UPLOAD", "URL"], default: "URL" },
        courseId: { type: Schema.Types.ObjectId, ref: "MataKuliah", default: null },
        courseName: { type: String, trim: true, default: "" },
        cpmkIds: {
          type: [{ type: Schema.Types.ObjectId, ref: "MatkulCpmk" }],
          default: []
        },
        order: { type: Number, default: 0 },
        isActive: { type: Boolean, default: true },
        pretestQuestions: {
          type: [{
            questionText: { type: String, trim: true, default: "" },
            options: [{
              label: String,
              text: String
            }],
            correctAnswer: String,
            score: { type: Number, default: 10 },
            order: { type: Number, default: 0 },
            isActive: { type: Boolean, default: true }
          }],
          default: []
        }
      }],
      default: []
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

klasterSchema.index({ isActive: 1, namaKlaster: 1 });

export type KlasterDocument = InferSchemaType<typeof klasterSchema> & { _id: string; createdAt: Date; updatedAt: Date };

export const Klaster =
  (models.Klaster as Model<KlasterDocument> | undefined) ??
  model<KlasterDocument>("Klaster", klasterSchema);
