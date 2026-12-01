export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const unauthorized = () => new AppError(401, "UNAUTHORIZED", "Anda harus masuk sebagai administrator.");
export const forbidden = () => new AppError(403, "FORBIDDEN", "Anda tidak memiliki izin untuk tindakan ini.");
export const notFound = (what = "Data") => new AppError(404, "NOT_FOUND", `${what} tidak ditemukan.`);
export const conflict = (message: string) => new AppError(409, "CONFLICT", message);
export const invalid = (message: string, fields?: Record<string, string>) =>
  new AppError(422, "VALIDATION_ERROR", message, fields);
