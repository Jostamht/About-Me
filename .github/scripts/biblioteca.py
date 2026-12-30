"""Lee el formulario de un issue y actualiza biblioteca.json."""
import io, json, os, re, sys, unicodedata, urllib.request
from pathlib import Path

TIPOS = {"Película", "Serie", "Anime", "Libro", "Manga", "Videojuego", "Música"}
MOMENTOS = {"De ahora", "De siempre"}
IMAGEN = re.compile(r"https://github\.com/user-attachments/assets/[0-9a-f-]{36}")
MAXIMO = 15 * 1024 * 1024
DATOS, CARPETA = Path("biblioteca.json"), Path("assets/biblioteca")


def campos(cuerpo):
    partes = re.split(r"^### (.+?)\s*$", cuerpo.replace("\r", ""), flags=re.M)[1:]
    pares = {k: v.strip() for k, v in zip(partes[::2], partes[1::2])}
    return {k: "" if v == "_No response_" else v for k, v in pares.items()}


def clave(texto):
    plano = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", plano).strip("-")[:60]


def descargar(url):
    with urllib.request.urlopen(url, timeout=30) as r:
        datos = r.read(MAXIMO + 1)
    if len(datos) > MAXIMO:
        sys.exit("La imagen pesa más de 15 MB.")
    return datos


def guardar_imagen(datos, destino):
    from PIL import Image, ImageOps
    foto = ImageOps.exif_transpose(Image.open(io.BytesIO(datos))).convert("RGB")
    foto.thumbnail((600, 900))
    destino.parent.mkdir(parents=True, exist_ok=True)
    foto.save(destino, "JPEG", quality=84, optimize=True, progressive=True)


def aplicar(items, c, bajar=descargar):
    titulo = " ".join(c.get("Título", "").split())[:120]
    if not titulo:
        sys.exit("Falta el título.")
    viejo = next((x for x in items if x["titulo"].casefold() == titulo.casefold()), None)
    if c.get("¿Qué quieres hacer?") == "Quitar":
        if not viejo:
            sys.exit(f"No encontré «{titulo}» en la biblioteca.")
        return [x for x in items if x is not viejo]
    if c.get("Tipo") not in TIPOS or c.get("Momento") not in MOMENTOS:
        sys.exit("Tipo o momento desconocido.")
    nuevo = {**(viejo or {}), "titulo": titulo, "tipo": c["Tipo"], "momento": c["Momento"]}
    if nota := " ".join(c.get("Nota", "").split())[:240]:
        nuevo["nota"] = nota
    if enlace := c.get("Enlace", ""):
        if not re.fullmatch(r"https://[^\s\"'<>]+", enlace):
            sys.exit("El enlace tiene que empezar con https://")
        nuevo["enlace"] = enlace
    if url := IMAGEN.search(c.get("Imagen", "")):
        # El final del identificador evita que el navegador muestre una portada vieja
        destino = CARPETA / f"{clave(titulo) or 'item'}-{url[0][-6:]}.jpg"
        guardar_imagen(bajar(url[0]), destino)
        nuevo["imagen"] = destino.as_posix()
    # Lo más nuevo va primero
    return [nuevo] + [x for x in items if x is not viejo]


if __name__ == "__main__":
    evento = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text())
    items = aplicar(json.loads(DATOS.read_text()), campos(evento["issue"]["body"]))
    DATOS.write_text(json.dumps(items, ensure_ascii=False, indent=2) + "\n")
