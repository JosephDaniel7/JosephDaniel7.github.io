# josephdaniel7.github.io

Mi página personal: proyectos, experiencia y contacto.

HTML, CSS y JavaScript sin dependencias ni compilación. Para verla en local:

```bash
python3 -m http.server 8000
```

- `index.html`: portada con una tarjeta por proyecto.
- `proyectos/`: una ficha por proyecto, con cómo funciona, qué hice, las herramientas y las capturas.

Tiene modo claro y oscuro, y se puede leer completa sin JavaScript.

La tipografía es [Inter](https://github.com/rsms/inter), con licencia SIL OFL 1.1 (`assets/fonts/OFL.txt`).

Los iconos salen de Simple Icons, Devicon, Lobe Icons y Lucide (`assets/img/iconos.txt`).

Al cambiar `styles.css`, `script.js` o `iconos.svg`, sube el número `?v=` en las páginas. Sin eso, quien ya visitó el sitio puede seguir viendo la versión anterior:

```bash
sed -i 's/?v=11/?v=12/g' index.html proyectos/*.html
```
