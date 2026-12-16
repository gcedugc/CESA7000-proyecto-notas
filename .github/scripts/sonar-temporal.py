"""Inicializa exclusivamente el SonarQube temporal del runner de Actions."""
import base64
import http.client
import json
import os
import secrets
import time
import urllib.error
import urllib.parse
import urllib.request

url = os.environ["SONAR_HOST_URL"]
for intento in range(120):
    try:
        with urllib.request.urlopen(url + "/api/system/status", timeout=5) as respuesta:
            if json.load(respuesta)["status"] == "UP":
                break
    except (urllib.error.URLError, TimeoutError, ConnectionError, http.client.RemoteDisconnected):
        pass
    time.sleep(3)
else:
    raise RuntimeError("SonarQube no ha arrancado en el tiempo previsto")


def enviar(ruta, clave, datos):
    auth = base64.b64encode(("admin:" + clave).encode()).decode()
    peticion = urllib.request.Request(
        url + ruta,
        data=urllib.parse.urlencode(datos).encode(),
        headers={"Authorization": "Basic " + auth},
    )
    with urllib.request.urlopen(peticion, timeout=30) as respuesta:
        contenido = respuesta.read()
        return json.loads(contenido) if contenido else None


clave = secrets.token_urlsafe(32)
enviar("/api/users/change_password", "admin",
       {"login": "admin", "previousPassword": "admin", "password": clave})
enviar("/api/projects/create", clave,
       {"project": "cesa7000-notas", "name": "CESA7000 API de notas", "mainBranch": "main"})
token = enviar("/api/user_tokens/generate", clave,
               {"name": "actions", "type": "PROJECT_ANALYSIS_TOKEN",
                "projectKey": "cesa7000-notas"})["token"]
print("::add-mask::" + token)
with open(os.environ["GITHUB_ENV"], "a", encoding="utf-8") as destino:
    destino.write("SONAR_TOKEN=" + token + "\n")
print("SonarQube temporal preparado")
