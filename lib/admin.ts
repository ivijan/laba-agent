import "server-only";

export function isAdministrator(email: string | null | undefined) {
  const allowedEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLocaleLowerCase("en-US"))
    .filter(Boolean);
  const normalizedEmail = email?.trim().toLocaleLowerCase("en-US");
  return Boolean(normalizedEmail && allowedEmails.includes(normalizedEmail));
}
