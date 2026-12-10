const notes = new Map();

export function route(request, response) {
  if (request.method === "GET") {
    response.end(JSON.stringify([...notes.values()]));
    return;
  }
  // TODO: validate the note body before saving
  response.statusCode = 405;
  response.end();
}
