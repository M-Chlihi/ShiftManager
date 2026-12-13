"use strict";

// Like expect(res.status).toBe(code), but a failure also prints the response body,
// so you see the server's error message instead of just "Expected 200, received 401".
function expectStatus(res, status) {
  if (res.status !== status) {
    throw new Error(
      `Expected status ${status} but received ${res.status}\nResponse body: ${JSON.stringify(res.body, null, 2)}`,
    );
  }
}

module.exports = { expectStatus };
