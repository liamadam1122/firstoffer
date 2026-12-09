import { NextResponse } from "next/server";
import { getIdentity } from "../../../../cursor/identity";

export async function GET(request: Request) {
  const identity = await getIdentity(request);
  if (!identity.verified) {
    return NextResponse.json(
      { signedIn: false, reason: identity.reason },
      { status: 401, headers: { "cache-control": "private, no-store" } },
    );
  }
  if (identity.kind !== "person") {
    return NextResponse.json(
      { signedIn: false, reason: "not_a_person" },
      { status: 403, headers: { "cache-control": "private, no-store" } },
    );
  }
  return NextResponse.json(
    {
      signedIn: true,
      name: identity.name || "",
      email: identity.email || "",
      simulated: identity.simulated === true,
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}
