import mongoose from "mongoose";

const MatkulResultSchema = new mongoose.Schema(
  {
    matkulId: { type: mongoose.Schema.Types.ObjectId, ref: "MataKuliah" },
    matkulName: String,
    rawScore: Number,
    adjustedScore: Number,
    finalScore: Number,
    finalGrade: String,
    gradingPolicySnapshot: String, // PURE_ATTEMPT_1 | PURE_ATTEMPT_2 | STANDARDIZED_ATTEMPT_2
    gradeBoosterEnabled: Boolean,
    adjustmentApplied: Number,
  },
  { _id: false }
);

const AttemptAnswerSchema = new mongoose.Schema(
  {
    questionId: { type: mongoose.Schema.Types.ObjectId, ref: "AssessmentQuestion" },
    matkulId: { type: mongoose.Schema.Types.ObjectId, ref: "MataKuliah" },
    selectedAnswer: String,
    isCorrect: Boolean,
    weight: { type: Number, default: 10 },
  },
  { _id: false }
);

const AttemptHistorySchema = new mongoose.Schema(
  {
    attemptNumber: { type: Number, required: true },
    submittedAt: { type: Date, required: true },
    answers: { type: [AttemptAnswerSchema], default: [] },
    matkulResults: { type: [MatkulResultSchema], default: [] },
    overallRawScore: Number,
    overallFinalScore: Number,
    passed: Boolean,
  },
  { _id: false }
);

const AssessmentAttemptSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    klasterId: { type: mongoose.Schema.Types.ObjectId, ref: "Klaster", required: true },
    status: {
      type: String,
      enum: ["Draft", "NeedsRetake", "Submitted", "Completed"],
      default: "Draft",
    },
    attemptCount: { type: Number, default: 0 },
    answers: { type: [AttemptAnswerSchema], default: [] },
    matkulResults: { type: [MatkulResultSchema], default: [] },
    attemptHistory: { type: [AttemptHistorySchema], default: [] },
    submittedAt: Date,
    certificateNumber: String,
    certificateIssuedAt: Date,
    certificateVerifyToken: { type: String, unique: true, sparse: true },
    learningProgress: {
      type: [
        {
          materialId: { type: mongoose.Schema.Types.ObjectId },
          isWatched: { type: Boolean, default: false },
          watchedAt: Date,
          pretestSubmittedAt: Date,
          pretestScore: Number,
          isCompleted: { type: Boolean, default: false },
          pretestAnswers: [
            {
              questionId: { type: mongoose.Schema.Types.ObjectId },
              selectedOption: String,
              isCorrect: Boolean,
            },
          ],
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

AssessmentAttemptSchema.index({ userId: 1, klasterId: 1 }, { unique: true });

export const AssessmentAttempt =
  mongoose.models.AssessmentAttempt ||
  mongoose.model("AssessmentAttempt", AssessmentAttemptSchema);
