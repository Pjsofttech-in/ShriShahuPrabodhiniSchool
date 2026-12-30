// Converts an axios/API error into a message that is safe to show to students.
// Raw status lines ("Request failed with status code 401"), stack traces and
// server internals are never returned.

const TECHNICAL_MESSAGE = /exception|stack|sql|hibernate|constraint|java\.|org\.|null ?pointer|status code|axios|undefined|<\/?[a-z]/i;

function getBackendMessage(error) {
  const data = error?.response?.data;
  const message = typeof data === "string" ? data : data?.message || data?.error;
  return typeof message === "string" ? message.trim() : "";
}

function isReadableMessage(message) {
  return Boolean(message) && message.length <= 200 && !TECHNICAL_MESSAGE.test(message);
}

export function getReadableBackendMessage(error, fallback) {
  if (error?.response?.status >= 500) return fallback;

  const message = getBackendMessage(error);
  return isReadableMessage(message) ? message : fallback;
}

export function getApiErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  const status = error?.response?.status;

  if (status === 401) return "Please login to continue.";
  if (status === 403) return "You do not have permission to perform this action.";
  if (status === 404) return "The requested information could not be found.";
  if (status === 408 || error?.code === "ECONNABORTED") return "The request timed out. Please try again.";
  if (status === 429) return "Too many requests. Please wait a moment and try again.";
  if (status >= 500) return "The server is facing a problem right now. Please try again later.";

  if (!error?.response && (error?.request || error?.code === "ERR_NETWORK" || error?.message === "Network Error")) {
    return "Unable to reach the server. Please check your internet connection and try again.";
  }

  // 400 / 409 / 422: business messages from the backend (e.g. attempt limit reached) are meant for the user.
  if (status >= 400 && status < 500) {
    const message = getBackendMessage(error);
    if (isReadableMessage(message)) return message;
    return fallback;
  }

  // Errors raised by the frontend itself (new Error("...")) are written for users in this project.
  const ownMessage = typeof error?.message === "string" ? error.message.trim() : "";
  if (!error?.response && isReadableMessage(ownMessage)) return ownMessage;

  return fallback;
}

export function isUnauthorizedError(error) {
  return error?.response?.status === 401;
}
