// Throw new HttpError(400, 'message', 'field') inside a route; app.js turns it into JSON.
class HttpError extends Error {
  constructor(status, message, field) { super(message); this.status = status; this.field = field; }
}
module.exports = { HttpError };
