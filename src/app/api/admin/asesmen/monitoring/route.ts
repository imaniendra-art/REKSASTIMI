import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectMongoDB } from "@/lib/mongodb";
import { requireRoles } from "@/lib/admin-auth";
import { AssessmentAttempt } from "@/models/AssessmentAttempt";
import { Klaster } from "@/models/Klaster";
import { User } from "@/models/User";
import { ApplicantProfile } from "@/models/ApplicantProfile";

export async function GET(request: NextRequest) {
  const { response } = await requireRoles(["admin", "akademik"]);
  if (response) return response;

  try {
    await connectMongoDB();

    const klasterId = request.nextUrl.searchParams.get("klasterId") || "";
    const status = request.nextUrl.searchParams.get("status") || "";
    const adjustedOnly = request.nextUrl.searchParams.get("adjustedOnly") === "1";
    const q = (request.nextUrl.searchParams.get("q") || "").trim().toLowerCase();

    const filter: Record<string, unknown> = {};
    if (klasterId && isValidObjectId(klasterId)) {
      filter.klasterId = klasterId;
    }
    if (status && ["Draft", "NeedsRetake", "Completed"].includes(status)) {
      filter.status = status;
    }

    const attempts = await AssessmentAttempt.find(filter)
      .populate({ path: "userId", model: User, select: "name username email" })
      .populate({ path: "klasterId", model: Klaster, select: "namaKlaster kkmScore maxAttempts" })
      .sort({ updatedAt: -1 })
      .limit(300)
      .lean();

    const userIds = attempts.map((a: any) => a.userId?._id).filter(Boolean);
    const profiles = await ApplicantProfile.find({ userId: { $in: userIds } })
      .select("userId registrationNumber nim")
      .lean();

    const profileMap = new Map<string, any>();
    for (const p of profiles as any[]) {
      profileMap.set(p.userId.toString(), p);
    }

    let rows = attempts.map((a: any) => {
      const uid = a.userId?._id?.toString() || "";
      const profile = profileMap.get(uid);
      const results = Array.isArray(a.matkulResults) ? a.matkulResults : [];
      const history = Array.isArray(a.attemptHistory) ? a.attemptHistory : [];
      const hasAdjustment = results.some((r: any) => (r.adjustmentApplied || 0) > 0);
      const avgRaw =
        results.length > 0
          ? Math.round(results.reduce((s: number, r: any) => s + (r.rawScore ?? r.finalScore ?? 0), 0) / results.length)
          : null;
      const avgFinal =
        results.length > 0
          ? Math.round(results.reduce((s: number, r: any) => s + (r.finalScore ?? 0), 0) / results.length)
          : null;

      return {
        id: a._id.toString(),
        studentName: a.userId?.name || "-",
        username: a.userId?.username || "-",
        registrationNumber: profile?.registrationNumber || profile?.nim || "-",
        klasterId: a.klasterId?._id?.toString() || "",
        klasterName: a.klasterId?.namaKlaster || "-",
        status: a.status,
        attemptCount: a.attemptCount || (a.status === "Completed" ? 1 : 0),
        certificateNumber: a.certificateNumber || null,
        certificateVerifyToken: a.certificateVerifyToken || null,
        submittedAt: a.submittedAt || null,
        updatedAt: a.updatedAt,
        avgRawScore: avgRaw,
        avgFinalScore: avgFinal,
        hasAdjustment,
        matkulResults: results.map((r: any) => ({
          matkulId: r.matkulId?.toString() || "",
          matkulName: r.matkulName || "-",
          rawScore: r.rawScore ?? 0,
          adjustedScore: r.adjustedScore ?? r.finalScore ?? 0,
          finalScore: r.finalScore ?? 0,
          finalGrade: r.finalGrade || "-",
          adjustmentApplied: r.adjustmentApplied ?? 0,
          gradingPolicySnapshot: r.gradingPolicySnapshot || "PURE_ATTEMPT_1",
        })),
        attemptHistory: history.map((h: any) => ({
          attemptNumber: h.attemptNumber,
          submittedAt: h.submittedAt,
          overallRawScore: h.overallRawScore,
          overallFinalScore: h.overallFinalScore,
          passed: h.passed,
          matkulResults: (h.matkulResults || []).map((r: any) => ({
            matkulId: r.matkulId?.toString() || "",
            matkulName: r.matkulName || "-",
            rawScore: r.rawScore ?? 0,
            finalScore: r.finalScore ?? 0,
            finalGrade: r.finalGrade || "-",
            adjustmentApplied: r.adjustmentApplied ?? 0,
            gradingPolicySnapshot: r.gradingPolicySnapshot || "-",
          })),
        })),
      };
    });

    if (adjustedOnly) {
      rows = rows.filter((r) => r.hasAdjustment || r.attemptCount >= 2 || r.status === "NeedsRetake");
    }

    if (q) {
      rows = rows.filter(
        (r) =>
          r.studentName.toLowerCase().includes(q) ||
          r.username.toLowerCase().includes(q) ||
          r.registrationNumber.toLowerCase().includes(q) ||
          r.klasterName.toLowerCase().includes(q) ||
          (r.certificateNumber || "").toLowerCase().includes(q)
      );
    }

    const summary = {
      total: rows.length,
      completed: rows.filter((r) => r.status === "Completed").length,
      needsRetake: rows.filter((r) => r.status === "NeedsRetake").length,
      adjustedCount: rows.filter((r) => r.hasAdjustment).length,
      pureAttempt1Count: rows.filter((r) => r.status === "Completed" && !r.hasAdjustment && r.attemptCount <= 1).length,
    };

    return NextResponse.json({ data: rows, summary });
  } catch (error) {
    console.error("Error fetching LMS monitoring:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
