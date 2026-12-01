import { NextResponse } from "next/server";
import { getApplicationsFromSheet } from "@/lib/google-sheets";
import { CLOSED_APPLICATION_STATUSES } from "@/lib/constants/application-status";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const jobId = searchParams.get("jobId") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");

    let results = await getApplicationsFromSheet();

    if (jobId) {
      const jobIds = jobId.split(",");
      results = results.filter((app) => app.jobId && jobIds.includes(app.jobId));
    }

    if (status === "ACTIVE" || status === "") {
      const hidden = CLOSED_APPLICATION_STATUSES as string[];
      results = results.filter((app) => !hidden.includes(app.status || "NEW"));
    } else if (status && status !== "ALL") {
      results = results.filter((app) => app.status === status);
    }

    results.sort((a, b) => {
      const timeA = a.updatedAt || a.createdAt || "";
      const timeB = b.updatedAt || b.createdAt || "";
      return String(timeB).localeCompare(String(timeA));
    });

    if (search) {
      const lowerSearch = search.toLowerCase();
      results = results.filter(
        (app) =>
          (app.fullName && app.fullName.toLowerCase().includes(lowerSearch)) ||
          (app.applicationId &&
            app.applicationId.toLowerCase().includes(lowerSearch)) ||
          (app.cccd && app.cccd.includes(search)) ||
          (app.phone && app.phone.includes(search)),
      );
    }

    const total = results.length;
    const paginatedResults = results.slice((page - 1) * limit, page * limit);

    return NextResponse.json({
      data: paginatedResults,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("Error fetching applications:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
