import { NextResponse } from "next/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  return NextResponse.json(
    {
      success: false,
      error: "Learning plan is not implemented yet.",
      studentId: id,
    },
    { status: 501 }
  );
}

export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  return NextResponse.json(
    {
      success: false,
      error: "Learning plan is not implemented yet.",
      studentId: id,
    },
    { status: 501 }
  );
}