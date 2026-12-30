# José Pablo

Mi página personal: https://jostamht.github.io/About-Me/

## Agregar algo al cuarto

Abre [este formulario](https://github.com/Jostamht/About-Me/issues/new?template=agregar.yml), también desde el celular. Escribe el título, elige el tipo y sube la portada. La página se actualiza sola en un par de minutos. El mismo formulario sirve para cambiar o quitar algo.

Solo funciona con la cuenta dueña del repositorio.

## Dónde está cada cosa

La página es un cuarto en 3D. Cada sección es un objeto: el retrato y las ruedas en la pared, la tele, el librero, la consola, el discman, el escritorio, las tarjetas colgadas y el teléfono.

| Archivo | Qué tiene |
| --- | --- |
| `index.html` | Los textos de marcas, recorrido y contacto. El cuarto los lee de ahí. También es la versión sin 3D |
| `js/stats.js` | Los números de las dos ruedas |
| `biblioteca.json` | Películas, series, libros, mangas, juegos y música |
| `js/altillo.js` | Los muebles, las luces y el cielo |
| `js/cuarto.js` | La cámara, los toques y las fichas |
| `js/musica.js` | El bolero, tocado por el navegador |

No hay nada que compilar. Para verla en tu computadora: `python3 -m http.server`.
