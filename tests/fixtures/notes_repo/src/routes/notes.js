const notes = new Map();

export function route(request, response) {
  if (request.method === "GET") {
    response.end(JSON.stringify([...notes.values()]));
    return;
  }
  response.statusCode = 405;
  response.end();
}
