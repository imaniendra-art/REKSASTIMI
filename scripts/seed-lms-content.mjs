import fs from "fs/promises";
import path from "path";
import mongoose from "mongoose";

const fileArg = process.argv[2];
if (!fileArg) {
  console.error("Usage: node --env-file=.env scripts/seed-lms-content.mjs <path-to-json>");
  process.exit(1);
}

const resolvedPath = path.resolve(process.cwd(), fileArg);
const raw = await fs.readFile(resolvedPath, "utf-8");
const payload = JSON.parse(raw);

if (!payload.klasterId || !Array.isArray(payload.learningMaterials) || !Array.isArray(payload.questions)) {
  throw new Error("Invalid LMS content JSON structure.");
}

// 1. Validate YouTube URLs via oEmbed before writing
for (const mat of payload.learningMaterials) {
  if (mat.videoUrl) {
    const match = mat.videoUrl.match(/embed\/([A-Za-z0-9_-]{11})/);
    if (!match) {
      throw new Error(`Invalid YouTube embed URL in material "${mat.title}": ${mat.videoUrl}`);
    }
    const watchUrl = `https://www.youtube.com/watch?v=${match[1]}`;
    const oe = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`);
    if (!oe.ok) {
      throw new Error(`YouTube oEmbed check failed (${oe.status}) for ${watchUrl}`);
    }
  }
}

// 2. Validate answer key balance
const keyCounts = { A: 0, B: 0, C: 0, D: 0 };
for (const q of payload.questions) {
  if (!["A", "B", "C", "D"].includes(q.correctAnswer)) {
    throw new Error(`Invalid correctAnswer "${q.correctAnswer}" in question: ${q.questionText}`);
  }
  keyCounts[q.correctAnswer]++;
}

await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;

const klasterObjectId = new mongoose.Types.ObjectId(payload.klasterId);
const existingKlaster = await db.collection("klasters").findOne({ _id: klasterObjectId });
if (!existingKlaster) {
  throw new Error(`Klaster not found: ${payload.klasterId}`);
}

// 3. Validate all courseIds and cpmkIds exist in live DB
const allCourseIds = new Set();
const allCpmkIds = new Set();
for (const m of payload.learningMaterials) {
  allCourseIds.add(m.courseId);
  for (const cid of m.cpmkIds || []) allCpmkIds.add(cid);
}
for (const q of payload.questions) {
  allCourseIds.add(q.courseId);
  for (const cid of q.cpmkIds || []) allCpmkIds.add(cid);
}

const foundCourses = await db
  .collection("matakuliahs")
  .find({ _id: { $in: [...allCourseIds].map((id) => new mongoose.Types.ObjectId(id)) } })
  .project({ _id: 1 })
  .toArray();
if (foundCourses.length !== allCourseIds.size) {
  throw new Error(`Course ID mismatch: expected ${allCourseIds.size}, found ${foundCourses.length}`);
}

const foundCpmks = await db
  .collection("matkulcpmks")
  .find({ _id: { $in: [...allCpmkIds].map((id) => new mongoose.Types.ObjectId(id)) } })
  .project({ _id: 1 })
  .toArray();
if (foundCpmks.length !== allCpmkIds.size) {
  throw new Error(`CPMK ID mismatch: expected ${allCpmkIds.size}, found ${foundCpmks.length}`);
}

// 4. Prepare learningMaterials with ObjectIds
const preparedMaterials = payload.learningMaterials.map((m, idx) => ({
  _id: new mongoose.Types.ObjectId(),
  title: m.title,
  description: m.description || "",
  videoUrl: m.videoUrl || "",
  pdfUrl: m.pdfUrl || "",
  pdfSourceType: m.pdfSourceType || "URL",
  courseId: m.courseId ? new mongoose.Types.ObjectId(m.courseId) : null,
  courseName: m.courseName || "",
  cpmkIds: (m.cpmkIds || []).map((cid) => new mongoose.Types.ObjectId(cid)),
  order: typeof m.order === "number" ? m.order : idx + 1,
  isActive: m.isActive !== false,
  pretestQuestions: (m.pretestQuestions || []).map((pq, pIdx) => ({
    _id: new mongoose.Types.ObjectId(),
    questionText: pq.questionText,
    options: pq.options,
    correctAnswer: pq.correctAnswer,
    score: typeof pq.score === "number" && pq.score > 0 ? pq.score : 10,
    order: typeof pq.order === "number" ? pq.order : pIdx + 1,
    isActive: pq.isActive !== false,
  })),
}));

// 5. Update Klaster
await db.collection("klasters").updateOne(
  { _id: klasterObjectId },
  {
    $set: {
      ...(payload.deskripsi && !existingKlaster.deskripsi ? { deskripsi: payload.deskripsi } : {}),
      lmsDeskripsi: payload.lmsDeskripsi,
      kkmScore: payload.kkmScore ?? 70,
      maxAttempts: payload.maxAttempts ?? 2,
      learningMaterials: preparedMaterials,
      isActive: true,
      updatedAt: new Date(),
    },
  }
);

// 6. Idempotent replace of MULTIPLE_CHOICE questions for this klaster
await db.collection("assessmentquestions").deleteMany({
  klaster: klasterObjectId,
  type: "MULTIPLE_CHOICE",
});

const now = new Date();
const questionDocs = payload.questions.map((q, idx) => ({
  klaster: klasterObjectId,
  course: new mongoose.Types.ObjectId(q.courseId),
  cpmkIds: (q.cpmkIds || []).map((cid) => new mongoose.Types.ObjectId(cid)),
  type: "MULTIPLE_CHOICE",
  questionText: q.questionText,
  options: q.options,
  correctAnswer: q.correctAnswer,
  score: typeof q.score === "number" && q.score > 0 ? q.score : 10,
  order: typeof q.order === "number" ? q.order : idx + 1,
  isActive: true,
  createdAt: now,
  updatedAt: now,
}));

await db.collection("assessmentquestions").insertMany(questionDocs);

console.log(`SEEDED: ${payload.namaKlaster}`);
console.log(`  Materials: ${preparedMaterials.length}`);
console.log(`  Pretests:  ${preparedMaterials.reduce((s, m) => s + m.pretestQuestions.length, 0)}`);
console.log(`  Final PG:  ${questionDocs.length}`);
console.log(`  Key dist:  A=${keyCounts.A}, B=${keyCounts.B}, C=${keyCounts.C}, D=${keyCounts.D}`);

await mongoose.disconnect();
