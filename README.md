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

## Jenkins local

Con Docker Desktop en marcha, ejecuta desde la raíz del proyecto:

```sh
docker compose up -d jenkins
docker compose ps
```

Abre http://127.0.0.1:8080 y completa el asistente de instalación la primera
vez. Para obtener la clave inicial en una terminal privada, ejecuta
`docker compose exec -T jenkins cat /var/jenkins_home/secrets/initialAdminPassword`.
No incluyas esa salida en las capturas. Instala los complementos sugeridos
y crea el usuario administrador local.

Usa `docker compose stop jenkins` para detener el servicio. El volumen
`jenkins_home` conserva los ajustes al volver a arrancarlo. El controlador
solo publica su interfaz en el equipo local. El agente de ejecución se
configura por separado.

### Agente de ejecución

En Administrar Jenkins, abre Nodos y crea un agente permanente llamado
`notas-docker`. Configura un ejecutor, directorio remoto `/home/jenkins/agent`,
etiqueta `notas-docker` y uso exclusivo para trabajos con esa etiqueta.
Selecciona el método en el que el agente se conecta al controlador.

Tras guardar, copia únicamente el secreto del agente en el archivo local
`.jenkins-agent-secret` de la raíz del proyecto, como texto sin comillas.
Git ignora este archivo. No lo incluyas en capturas ni en el ZIP de entrega.

```sh
docker compose up -d --build agente
docker compose exec agente docker version
```

Comprueba en Nodos que el agente aparece conectado. Se comunica por
WebSocket en la red de Compose. La imagen incluye Node.js 24, npm, Git
y el cliente Docker con Buildx. El socket permite controlar el motor Docker
del equipo, por lo que este agente se reserva para código de confianza.
Para detenerlo, ejecuta `docker compose stop agente`.

### Comprobación del acceso a GitHub

En Jenkins, crea una credencial de tipo usuario y contraseña con ID
`github-notas-lectura`. Usa como contraseña un token de GitHub limitado
a la lectura de contenidos de este repositorio. Guarda el token únicamente
en el almacén de credenciales de Jenkins.

Para comprobar la conexión, crea una tarea Pipeline con este script:

```groovy
node('notas-docker') {
    stage('Clonar main') {
        git branch: 'main', credentialsId: 'github-notas-lectura',
            url: 'https://github.com/gcedugc/CESA7000-proyecto-notas.git'
        sh 'git log -1 --oneline && test -f src/server.js'
    }
}
```

Comprueba en la consola que la tarea se ejecuta en `notas-docker`, muestra
el commit de `main` y termina con `SUCCESS`.

### SonarQube local

Ejecuta `docker compose up -d sonarqube` y espera a que
http://127.0.0.1:9000/api/system/status indique `UP`. La base de datos
integrada se usa para la práctica local. Los datos se conservan en volúmenes.

1. Abre http://127.0.0.1:9000, cambia la contraseña inicial y crea un proyecto
   local con clave `cesa7000-notas`, nombre `CESA7000 - API de notas` y rama `main`.
2. Genera un token de análisis limitado al proyecto. Guárdalo en Jenkins
   como credencial de tipo **Secret text** con ID `sonarqube-notas`.
3. Arranca el agente y ejecuta la tarea de integración. Desde la red de
   Compose el servidor se llama `http://sonarqube:9000`.

El analizador lee `sonar-project.properties` e importa la cobertura de Jest
desde `coverage/lcov.info`. Jenkins espera hasta 300 segundos el resultado
del control de calidad. Un error de análisis, un tiempo de espera agotado
o un control fallido impiden construir la imagen. Consulta el detalle en
el panel de SonarQube y en la salida de consola de Jenkins.

### Pipeline de integración continua

Crea una tarea de tipo Pipeline llamada `CESA7000-CI`. En la definición
selecciona **Pipeline script from SCM** y configura Git con estos valores:

- Repositorio: `https://github.com/gcedugc/CESA7000-proyecto-notas.git`
- Credencial: `github-notas-lectura`
- Rama: `*/main` (para validar una rama antes de fusionarla, usa su nombre en lugar de `main`)
- Ruta del script: `Jenkinsfile`

Pulsa **Construir ahora**. El agente clona la revisión seleccionada, instala
las dependencias del archivo de bloqueo y ejecuta Jest. Si las pruebas fallan,
Jenkins omite la construcción. Los informes de cobertura disponibles quedan
en los artefactos de la ejecución. La imagen local se etiqueta con los
primeros 12 caracteres del commit y su identificador aparece en la consola.

## Análisis de la imagen con Trivy

Después de construir la imagen, Jenkins ejecuta Trivy 0.76.0 fijado por digest.
El script `jenkins/trivy.sh` analiza los paquetes de la imagen local y genera
informes JSON y texto en `reports/`. Guarda también el ID de la imagen
y la versión del analizador. Jenkins archiva estos archivos incluso si falla
el control. La base de vulnerabilidades se actualiza al ejecutar el análisis.

El criterio inicial bloquea la ejecución si aparecen vulnerabilidades HIGH o
CRITICAL, incluidas las que aún no tienen corrección. Este criterio es una
decisión del proyecto. Los errores del analizador también detienen el pipeline.
Las incidencias deben revisarse antes de publicar la imagen.

El contenedor del analizador usa el socket Docker del entorno local y un
volumen de caché llamado `cesa7000-trivy-cache`.

La primera comprobación detectó 38 hallazgos HIGH, 33 MEDIUM y 11 LOW.
Se actualizaron los paquetes de Alpine y se retiraron npm y Yarn de la
imagen de producción, porque la API no los necesita para ejecutarse.
El segundo análisis de la imagen corregida no detectó vulnerabilidades
con la base consultada. Se verificó también la respuesta HTTP de la API
y su ejecución como usuario node. Estos resultados pueden cambiar
cuando se actualice la base de vulnerabilidades.

## Publicación en Docker Hub

El pipeline publica en `eduuugc/cesa7000-notas` únicamente cuando ejecuta
la rama `main` y las etapas anteriores terminan correctamente. Las ramas
de trabajo omiten la publicación. La etiqueta identifica el commit.

Crea el repositorio `cesa7000-notas` en la cuenta `eduuugc` de Docker Hub
y un token con permisos de lectura y escritura. Guarda el usuario y el token
en Jenkins como credencial de tipo usuario y contraseña con ID
`dockerhub-notas`. El token se introduce en el campo contraseña.

El script usa un directorio temporal para la sesión de Docker y lo elimina
al finalizar. Los artefactos `dockerhub-enlace.txt` y `dockerhub-digest.json`
permiten localizar la imagen publicada. Para probarla, sustituye COMMIT
por la etiqueta que muestra Jenkins:

```sh
docker pull eduuugc/cesa7000-notas:COMMIT
docker run --rm -p 127.0.0.1:3002:3000 eduuugc/cesa7000-notas:COMMIT
```

## GitHub Actions

El workflow `.github/workflows/ci.yml` ejecuta pruebas, SonarQube, construcción
Docker y Trivy en Ubuntu. Reutiliza los scripts de Trivy y publicación de
Jenkins. Las pull requests ejecutan las comprobaciones y solo main publica.
Las etiquetas de Actions llevan el prefijo `gha-` para distinguirlas de Jenkins.

Guarda el token de lectura y escritura de Docker Hub en el secreto del
repositorio `DOCKERHUB_TOKEN`, desde Settings, Secrets and variables, Actions.
Los tokens de Jenkins no se transfieren automáticamente a GitHub.

Actions crea un SonarQube temporal y un token limitado al proyecto en cada
ejecución. No necesita acceso al SonarQube del ordenador, pero pierde el
historial de análisis entre ejecuciones. Los informes de calidad, cobertura,
Trivy y publicación se conservan como artefactos durante 30 días.

Jenkins conserva el entorno y su historial de SonarQube, y requiere mantener
el controlador y el agente. Actions proporciona ejecutores temporales y
disparadores integrados de push y pull request, con tiempo adicional de
arranque de SonarQube y consumo de minutos del plan de GitHub. Ambos aplican
los mismos controles antes de publicar. Las reglas sobre código nuevo de
SonarQube pueden producir resultados distintos al no compartir historial.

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
