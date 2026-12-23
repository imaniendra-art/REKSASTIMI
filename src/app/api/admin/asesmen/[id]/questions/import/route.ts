import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectMongoDB } from "@/lib/mongodb";
import { requireRoles } from "@/lib/admin-auth";
import { KlasterMatkul } from "@/models/KlasterMatkul";
import { MataKuliah } from "@/models/MataKuliah";
import { AssessmentQuestion } from "@/models/AssessmentQuestion";

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireRoles(["admin", "akademik"]);
  if (response) return response;

  const resolvedParams = await params;
  if (!isValidObjectId(resolvedParams.id)) {
    return NextResponse.json({ message: "ID klaster tidak valid" }, { status: 400 });
  }

  await connectMongoDB();
  const links = await KlasterMatkul.find({ klasterId: resolvedParams.id })
    .populate({ path: "matkulId", model: MataKuliah, select: "kode namaMatkul" })
    .lean();

  const sampleKode = (links[0] as any)?.matkulId?.kode || "MNJ101";
  const csv = [
    "kode_matkul,pertanyaan,opsi_a,opsi_b,opsi_c,opsi_d,kunci,bobot",
    `${sampleKode},"Contoh pertanyaan fungsi manajemen pertama adalah?","Perencanaan","Evaluasi","Pensiun","Audit eksternal",A,10`,
  ].join("\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="template-soal-lms-${resolvedParams.id}.csv"`,
    },
  });
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireRoles(["admin", "akademik"]);
  if (response) return response;

  try {
    const resolvedParams = await params;
    if (!isValidObjectId(resolvedParams.id)) {
      return NextResponse.json({ message: "ID klaster tidak valid" }, { status: 400 });
    }

    const contentType = request.headers.get("content-type") || "";
    let csvText = "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file") as File | null;
      if (!file) {
        return NextResponse.json({ message: "File CSV tidak ditemukan" }, { status: 400 });
      }
      csvText = await file.text();
    } else {
      const body = await request.json();
      csvText = String(body.csv || "");
    }

    const lines = csvText
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length < 2) {
      return NextResponse.json({ message: "File CSV harus memiliki header dan minimal 1 baris soal." }, { status: 400 });
    }

    const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
    const idx = (name: string) => headers.indexOf(name);

    const requiredCols = ["kode_matkul", "pertanyaan", "opsi_a", "opsi_b", "opsi_c", "opsi_d", "kunci"];
    const missing = requiredCols.filter((c) => idx(c) === -1);
    if (missing.length > 0) {
      return NextResponse.json(
        { message: `Kolom CSV kurang: ${missing.join(", ")}` },
        { status: 400 }
      );
    }

    await connectMongoDB();
    const links = await KlasterMatkul.find({ klasterId: resolvedParams.id })
      .populate({ path: "matkulId", model: MataKuliah, select: "kode namaMatkul" })
      .lean();

    const matkulByKode = new Map<string, string>();
    for (const lm of links as any[]) {
      if (lm.matkulId?.kode) {
        matkulByKode.set(String(lm.matkulId.kode).trim().toUpperCase(), lm.matkulId._id.toString());
      }
    }

    const docsToInsert: any[] = [];
    const errors: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      const kodeMatkul = (cols[idx("kode_matkul")] || "").trim().toUpperCase();
      const questionText = (cols[idx("pertanyaan")] || "").trim();
      const optA = (cols[idx("opsi_a")] || "").trim();
      const optB = (cols[idx("opsi_b")] || "").trim();
      const optC = (cols[idx("opsi_c")] || "").trim();
      const optD = (cols[idx("opsi_d")] || "").trim();
      const kunci = (cols[idx("kunci")] || "").trim().toUpperCase();
      const bobotRaw = idx("bobot") !== -1 ? Number(cols[idx("bobot")]) : 10;
      const bobot = Number.isFinite(bobotRaw) && bobotRaw > 0 ? bobotRaw : 10;

      const courseId = matkulByKode.get(kodeMatkul);
      if (!courseId) {
        errors.push(`Baris ${i + 1}: kode_matkul "${kodeMatkul}" tidak ditemukan di klaster ini.`);
        continue;
      }
      if (!questionText || !optA || !optB || !optC || !optD) {
        errors.push(`Baris ${i + 1}: pertanyaan dan seluruh opsi A-D wajib diisi.`);
        continue;
      }
      if (!["A", "B", "C", "D"].includes(kunci)) {
        errors.push(`Baris ${i + 1}: kunci harus A, B, C, atau D.`);
        continue;
      }

      docsToInsert.push({
        klaster: resolvedParams.id,
        course: courseId,
        type: "MULTIPLE_CHOICE",
        questionText,
        options: [
          { label: "A", text: optA },
          { label: "B", text: optB },
          { label: "C", text: optC },
          { label: "D", text: optD },
        ],
        correctAnswer: kunci,
        score: bobot,
        order: i,
        isActive: true,
      });
    }

    if (docsToInsert.length === 0) {
      return NextResponse.json(
        { message: "Tidak ada baris valid untuk diimpor.", errors },
        { status: 400 }
      );
    }

    await AssessmentQuestion.insertMany(docsToInsert);

    return NextResponse.json({
      message: `${docsToInsert.length} soal berhasil diimpor.`,
      data: {
        insertedCount: docsToInsert.length,
        skippedCount: errors.length,
        errors,
      },
    });
  } catch (error) {
    console.error("Error importing questions:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
