"""Convierte contenido/<biblioteca>/*.md en los datos que lee la página.

python3 herramientas/bibliotecas.py [destino] [--ejemplos 300]
Un índice liviano por biblioteca y un archivo aparte por reseña, para que
abrir la lista cueste lo mismo con 20 títulos que con 800.
--ejemplos suma juegos de relleno: solo para la muestra, nunca para la página real.
"""
import argparse, datetime, json, random
from pathlib import Path
import yaml
from markdown_it import MarkdownIt

BIBLIOTECAS = ["cine", "libros", "videojuegos", "musica"]
LISTA = ["titulo", "tipo", "autor", "estudio", "anio", "plataforma", "genero", "estado", "nota", "fecha", "horas", "portada", "frase", "momento"]
md = MarkdownIt("commonmark", {"html": False})
ap = argparse.ArgumentParser(); ap.add_argument("destino", nargs="?", default="."); ap.add_argument("--ejemplos", type=int, default=0)
op = ap.parse_args(); datos = Path(op.destino) / "datos"
html = lambda t: md.render(t).replace('src="/assets/', 'src="assets/')  # el editor guarda las fotos con / al principio


def leer(archivo):
    _, cabeza, cuerpo = archivo.read_text().split("---", 2)
    return yaml.safe_load(cabeza) or {}, cuerpo.strip()


def escribir(ruta, x):
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(json.dumps(x, ensure_ascii=False, separators=(",", ":"), default=str))


def ejemplos(n):
    z = random.Random(12); cuenta = {}; hoy = datetime.date(2026, 12, 20)
    generos = ["Aventura", "Rol", "Carreras", "Terror", "Plataformas", "Estrategia", "Puzles", "Deportes"]
    for i in range(n):
        g = z.choices(generos, [6, 6, 3, 3, 4, 3, 3, 2])[0]; cuenta[g] = k = cuenta.get(g, 0) + 1
        estado = "Terminado" if i < 4 else z.choices(["Terminado", "Jugando", "Abandonado", "Pendiente"], [80, 4, 8, 8])[0]
        x = {"id": f"{g.lower()}-de-ejemplo-{k}", "titulo": f"{g} de ejemplo {k}", "tipo": "Videojuego", "estudio": "Estudio de ejemplo", "anio": z.randint(1996, 2026),
             "plataforma": z.choice(["PC", "PlayStation", "Xbox", "Nintendo", "Celular"]), "genero": [g], "estado": estado, "dibujo": f"{g.lower()}-{z.randrange(6)}"}
        if estado != "Pendiente":
            hoy -= datetime.timedelta(days=z.randint(1, 17)); x["fecha"] = str(hoy); x["horas"] = z.randint(4, 120)
            x["nota"] = "A" if i == 0 else z.choices("ABCDE", [22, 36, 24, 12, 6])[0]
        if estado != "Pendiente" and (i < 4 or z.random() < .7):
            x["frase"] = "Frase de ejemplo: aquí va, en una línea, lo que te dejó este juego."; x["texto"] = "ejemplo"
            x["rueda"] = {c: z.choice("AABBCCDE") for c in ["Historia", "Jugabilidad", "Arte", "Música", "Dificultad", "Rejugable"]}
        yield x


RESENA = """Este es un texto de ejemplo. Aquí va tu reseña, con tus palabras y del largo que quieras: dos líneas o dos páginas.

Este segundo párrafo está de relleno para ver cómo se lee un texto largo en el celular y en la computadora. No dice nada de ningún juego. Solo ocupa el lugar de tus ideas, con renglones de un ancho cómodo y aire entre un párrafo y otro.

## Un subtítulo, si te hace falta

Otro párrafo de relleno. Puedes partir una reseña larga en secciones, poner *cursivas*, **negritas** y enlaces, o no usar nada de eso y escribir de corrido.

> Una frase que quieras destacar se ve así, más grande que el resto.

Y un párrafo final de ejemplo, para cerrar la página con el largo que tendría una reseña normal."""

total = {}
for b in BIBLIOTECAS:
    items = []
    for f in sorted(Path("contenido", b).glob("*.md")):
        c, cuerpo = leer(f)
        if c.get("borrador"):
            continue
        x = {"id": f.stem, **{k: c[k] for k in LISTA if c.get(k) not in (None, "", [])}}
        if isinstance(x.get("genero"), str): x["genero"] = [x["genero"]]
        if "portada" in x: x["portada"] = x["portada"].lstrip("/")
        if x.get("estado") == "Pendiente": x.pop("fecha", None)
        rueda = {k: v for k, v in (c.get("rueda") or {}).items() if v}
        if rueda: x["rueda"] = rueda
        if cuerpo or c.get("spoilers"):
            x["texto"] = f.stem
            escribir(datos / b / f"{f.stem}.json", {"html": html(cuerpo), **({"spoilers": html(c["spoilers"])} if c.get("spoilers") else {})})
        items.append(x)
    if b == "videojuegos" and op.ejemplos:
        items += ejemplos(op.ejemplos)
        escribir(datos / b / "ejemplo.json", {"html": md.render(RESENA), "spoilers": md.render("Lo que escribas en la parte de spoilers queda tapado así hasta que alguien decida leerlo. Este también es un texto de ejemplo.")})
    escribir(datos / f"{b}.json", items); total[b] = len(items)
print(total)
