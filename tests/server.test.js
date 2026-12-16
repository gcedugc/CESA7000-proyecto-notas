const { once } = require('node:events');
const server = require('../src/server');

let base;

beforeAll(async () => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port;
});

afterAll(done => {
  server.close(done);
});

test.each([
  ['/', { mensaje: 'API de notas CESA7000' }],
  ['/media?notas=5,7,9', { media: 7, aprobado: true }],
  ['/calificacion?nota=7.5', { nota: 7.5, calificacion: 'Notable' }],
])('GET %s devuelve el resultado esperado', async (ruta, esperado) => {
  const respuesta = await fetch(base + ruta);
  expect(respuesta.status).toBe(200);
  expect(await respuesta.json()).toEqual(esperado);
});

test.each([
  ['GET', '/media', 400],
  ['GET', '/media?notas=5,,9', 400],
  ['GET', '/calificacion', 400],
  ['GET', '/calificacion?nota=abc', 400],
  ['GET', '/calificacion?nota=11', 400],
  ['GET', '/inexistente', 404],
  ['POST', '/', 405],
])('%s %s devuelve el error %i', async (method, ruta, estado) => {
  const respuesta = await fetch(base + ruta, { method });
  expect(respuesta.status).toBe(estado);
  expect(await respuesta.json()).toEqual({ error: expect.any(String) });
});
