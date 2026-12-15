# Cartas

Sitio estático (GitHub Pages) con cartas digitales. Cada carta física lleva un sticker NFC que abre la URL de su carta. HTML + CSS + JS vanilla, sin build.

```
.nojekyll, robots.txt, 404.html, index.html   portada neutra
assets/css/base.css                           sistema compartido (variables, layout, sobre)
assets/js/carta.js                            render de contenido.json + animación de apertura
_plantilla/                                   copia base para una carta nueva (rutas escritas para c/<codigo>/)
c/<codigo>/                                   una carta: index.html, tema.css (diseño), contenido.json (texto)
x/<ruta-secreta>/                             índice privado: cartas.json + index.html
```

Contenido y diseño están separados: el texto vive en `contenido.json`, el look en `tema.css`.
