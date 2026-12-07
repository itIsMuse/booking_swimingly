import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/db";

import Curriculum from "@/lib/models/Curriculum";
import CurriculumVersion from "@/lib/models/CurriculumVersion";

export async function GET() {
  try {
    await connectToDB();

    const curricula = await Curriculum.find({
      status: "active",
    })
      .sort({ name: 1 })
      .lean();

    const result = await Promise.all(
      curricula.map(async (curriculum: any) => {
        const versions = await CurriculumVersion.find({
          curriculum: curriculum._id,
          status: "published",
        })
          .sort({ versionNumber: -1 })
          .lean();

        return {
          _id: curriculum._id.toString(),
          name: curriculum.name,
          slug: curriculum.slug,
          pathway: curriculum.pathway,
          description: curriculum.description || "",
          status: curriculum.status,

          activeVersionId: curriculum.activeVersion
            ? curriculum.activeVersion.toString()
            : null,

          versions: versions.map((version: any) => ({
            _id: version._id.toString(),
            curriculum: version.curriculum.toString(),
            versionNumber: version.versionNumber,
            status: version.status,
            title: version.title,
            description: version.description || "",
            levels: version.levels || [],
            classPlans: version.classPlans || [],
          })),
        };
      })
    );

    return NextResponse.json({
      success: true,
      curricula: result,
    });
  } catch (error: any) {
    console.error("Failed to load curricula:", error);

    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Failed to load curricula.",
      },
      { status: 500 }
    );
  }
}