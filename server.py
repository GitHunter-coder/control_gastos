"""Servidor local: sirve la web y consulta tasas CETES en vivo a Banxico (SIE API).
Uso:  py server.py        (opcional: set BANXICO_TOKEN=tu_token)
Solo usa la librería estándar de Python."""
import http.server, json, os, time, urllib.request, urllib.error, datetime

PORT = int(os.environ.get("PORT", "8080"))
TOKEN = os.environ.get("BANXICO_TOKEN", "").strip()
# Series SIE de Banxico: tasa de rendimiento de CETES a 28, 91, 182 y 364 días
SERIES = {"SF43936": "28", "SF43939": "91", "SF43942": "182", "SF43945": "364"}
_cache = {"t": 0, "data": None}


def consultar():
    if time.time() - _cache["t"] < 900 and _cache["data"]:
        return _cache["data"]
    out = {"consulta": datetime.datetime.now().isoformat(), "fuente": "Banxico SIE API", "cetes": {}}
    if not TOKEN:
        out["error"] = "no hay BANXICO_TOKEN configurado"
        return out
    url = "https://www.banxico.org.mx/SieAPIRest/service/v1/series/%s/datos/oportuno" % ",".join(SERIES)
    try:
        req = urllib.request.Request(url, headers={"Bmx-Token": TOKEN, "Accept": "application/json"})
        with urllib.request.urlopen(req, timeout=15) as r:
            js = json.load(r)
        for s in js["bmx"]["series"]:
            plazo = SERIES.get(s["idSerie"])
            if plazo and s.get("datos"):
                d = s["datos"][0]
                out["cetes"][plazo] = {"dato": d["dato"], "fecha": d["fecha"]}
        _cache.update(t=time.time(), data=out)
    except (urllib.error.URLError, KeyError, ValueError, TimeoutError) as e:
        out["error"] = "Banxico no respondió: %s" % e
    return out


class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Evita que el navegador muestre una versión vieja guardada en caché
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def do_GET(self):
        if self.path.startswith("/api/tasas"):
            body = json.dumps(consultar()).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        else:
            super().do_GET()


if __name__ == "__main__":
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    print("Abre http://localhost:%d  (Ctrl+C para detener)" % PORT)
    print("Tasas en vivo:", "ACTIVAS" if TOKEN else "sin BANXICO_TOKEN (se mostrará aviso)")
    try:
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), H)
    except OSError:
        print("\nERROR: el puerto %d ya está en uso (probablemente una versión anterior sigue abierta)." % PORT)
        print("Cierra la ventana negra anterior, o ejecuta:  set PORT=8090  y vuelve a iniciar.")
        raise SystemExit(1)
    srv.serve_forever()
