/** True when visit_requests has not been created yet. */
export function isMissingVisitSchema(error: {
  code?: string | null;
  message?: string | null;
} | null): boolean {
  if (!error) return false;
  const code = error.code ?? "";
  if (code === "42P01" || code === "42703" || code === "PGRST204" || code === "PGRST205") {
    return true;
  }
  const message = (error.message ?? "").toLowerCase();
  return (
    message.includes("visit_requests") &&
    (message.includes("does not exist") ||
      message.includes("schema cache") ||
      message.includes("could not find the"))
  );
}
