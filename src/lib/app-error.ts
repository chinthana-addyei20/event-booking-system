// A small error class that carries an HTTP status code.
// We throw it anywhere in our code; the API route turns it into a JSON response.
export class AppError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
