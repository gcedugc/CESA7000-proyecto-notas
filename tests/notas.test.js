const { media, aprobado, calificacion } = require('../src/notas');

test('calcula la media de varias notas', () => {
  expect(media([5, 7, 9])).toBe(7);
});

test('un 4,9 no es un aprobado', () => {
  expect(aprobado(4.9)).toBe(false);
});

test('un 7,5 es un notable', () => {
  expect(calificacion(7.5)).toBe('Notable');
});

test.each([
  [0, 'Suspenso'], [4.99, 'Suspenso'],
  [5, 'Aprobado'], [5.99, 'Aprobado'],
  [6, 'Bien'], [6.99, 'Bien'],
  [7, 'Notable'], [8.99, 'Notable'],
  [9, 'Sobresaliente'], [10, 'Sobresaliente'],
])('la calificación de %s es %s', (nota, resultado) => {
  expect(calificacion(nota)).toBe(resultado);
});

test('un 5 exacto es un aprobado', () => {
  expect(aprobado(5)).toBe(true);
});

test('redondea la media de notas decimales a dos cifras', () => {
  expect(media([5.5, 6.5, 8])).toBe(6.67);
});

test.each([[[]], [null]])('rechaza una lista vacía o ausente (%j)', valor => {
  expect(() => media(valor)).toThrow('Hace falta al menos una nota');
});

test.each([-1, 10.1, NaN, '7'])('rechaza la nota inválida %p', nota => {
  const mensaje = 'La nota debe ser un número entre 0 y 10';
  expect(() => media([5, nota])).toThrow(mensaje);
  expect(() => aprobado(nota)).toThrow(mensaje);
  expect(() => calificacion(nota)).toThrow(mensaje);
});
