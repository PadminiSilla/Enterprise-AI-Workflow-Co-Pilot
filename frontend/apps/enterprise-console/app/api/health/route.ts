export async function GET() {
  return Response.json({
    status: "ok",
    service: "enterprise-console",
    timestamp: new Date().toISOString()
  });
}
