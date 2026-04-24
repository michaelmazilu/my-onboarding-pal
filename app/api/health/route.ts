import { NextResponse } from "next/server";
import { getDeploymentHealthPayload } from "@/lib/deployment-health";

export const dynamic = "force-dynamic";

export async function GET() {
  const body = getDeploymentHealthPayload();
  return NextResponse.json(body, {
    status: 200,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
