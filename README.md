# API de notas

Aplicación de ejemplo para el trabajo de CESA7000. Es un pequeño servidor HTTP en Node.js, sin dependencias, que hace cálculos sobre notas de 0 a 10.

## Requisitos

Node.js 24.

## Cómo arrancarla

```
npm start
```

El servidor escucha en http://localhost:3000. El puerto se puede cambiar con la variable de entorno `PORT`.

## Ejecución con Docker

Desde la raíz del proyecto, con Docker en ejecución:

```sh
docker build -t api-notas:local .
docker run --rm -d --name cesa7000-notas -p 127.0.0.1:3000:3000 api-notas:local
```

Abre http://127.0.0.1:3000/media?notas=5,7,9 para comprobar que la media
es 7. Para detener y retirar el contenedor, ejecuta `docker stop cesa7000-notas`.

La API solo usa módulos incluidos en Node.js. La imagen ejecuta el servidor
como usuario `node` y copia únicamente el código de la aplicación. Jest se
ejecuta fuera de la imagen de producción.

## Rutas

| Ruta | Ejemplo | Respuesta |
| --- | --- | --- |
| `/` | `/` | `{"mensaje":"API de notas CESA7000"}` |
| `/media` | `/media?notas=5,7,9` | `{"media":7,"aprobado":true}` |
| `/calificacion` | `/calificacion?nota=7.5` | `{"nota":7.5,"calificacion":"Notable"}` |

Las notas se escriben con punto para los decimales (6.5) y, en `/media`, separadas por comas.

Si los datos no son válidos (falta la nota, lista vacía, una nota fuera de 0 a 10, texto en lugar de números), responde con el código 400 y un mensaje de error. Una ruta que no existe devuelve 404, y cualquier método que no sea GET, 405.

## Estructura

```
src/notas.js      funciones de cálculo: media, aprobado y calificación
src/server.js     servidor HTTP que publica las funciones
tests/            algunos tests de ejemplo
```

La escala de calificaciones es la habitual: Suspenso (menos de 5), Aprobado (de 5 a menos de 6), Bien (de 6 a menos de 7), Notable (de 7 a menos de 9) y Sobresaliente (9 o más).

## Tests

Para instalar las dependencias y ejecutar las pruebas de Jest, usa estos comandos desde la raíz del proyecto:

```sh
npm ci
npm test
```

`npm run test:coverage` mide la cobertura de todo `src/` y genera el informe
`coverage/lcov-report/index.html`. Las pruebas unitarias cubren los cálculos,
los límites de calificación y los errores de validación. Las pruebas HTTP usan
un puerto local temporal y verifican las respuestas 200, 400, 404 y 405.
Queda pendiente probar el arranque directo mediante `npm start`.
