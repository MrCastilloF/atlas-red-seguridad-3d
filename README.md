# Atlas 3D · Red y seguridad Fortinet

Mapa de una topología de red y ciberseguridad Fortinet en **dos vistas**: el mapa plano interactivo y una **escena 3D** para recorrer la arquitectura con el ratón.

**Demo en vivo:** https://mrcastillof.github.io/atlas-red-seguridad-3d/

- **4 zonas, 13 nodos, 13 enlaces** y las **16 líneas del BOM**.
- Botón **🧊 Vista 3D** en la cabecera y en la portada.
- En 3D: mueve el cursor para inclinar la vista, ajusta el zoom y haz clic en un equipo para ver su ficha.

![Vista 3D](assets/vista-3d.png)

## Las dos vistas

| Vista | Qué hace |
|---|---|
| **Mapa** | Topología plana con zonas, enlaces animados, filtros por capa, panel de detalle por equipo, leyenda y riesgo por nodo |
| **3D** | El mismo mapa, sin cambiar ninguna caja ni ningún nombre, con una profundidad leve: capas separadas (zonas, enlaces, equipos, títulos), sombra suave y una inclinación mínima que sigue al cursor |

La vista 3D no redibuja la topología: **clona el SVG real del mapa** y lo separa en cuatro capas con un parallax de pocos píxeles. Así las cajas, los textos y las posiciones son exactamente los mismos que en el mapa plano. Sin Three.js, sin CDN y sin build.

## Controles de la vista 3D

| Acción | Cómo |
|---|---|
| Inclinar la vista | Mover el cursor sobre la escena |
| Acercar / alejar | Botones − / + |
| Ver el detalle de un equipo | Clic en su tarjeta |
| Volver al encuadre inicial | «Ajustar vista» |
| Activar o quitar la profundidad | «Profundidad» |
| Volver al mapa | «Vista 2D» o `Esc` |

También se puede abrir directamente con `?3d=1`:
https://mrcastillof.github.io/atlas-red-seguridad-3d/?3d=1

## Contenido

| Sección | Qué muestra |
|---|---|
| Portada | Cifras del proyecto calculadas desde los datos |
| Mapa | Topología interactiva con filtros y panel |
| 3D | Escena navegable |
| BOM | Las 16 líneas con SKU y cantidad, filtrables. Sin precios |
| Riesgos | Los cinco riesgos declarados (R1–R5) |
| Resolver issues | Plan de remediación: acción, solución, elementos obligatorios y sello en el equipo |
| Acerca de | Propósito, alcance, fuentes y límites |

## Fuentes

1. **BOM del proyecto** — 16 líneas: 2 FortiGate 120G, 2 FortiSwitch 1024E, 4 FortiSwitch 124G-FPOE, 6 FortiSwitch 124F, 34 transceptores SFP+SR, 9 FortiAP 243K, 2 FortiAP 231K, inyectores PoE y cables DAC.
2. **Diagrama de topología (.drawio)** — 4 zonas, 13 nodos, 13 enlaces y 5 riesgos declarados.

> **Trazabilidad.** Los archivos de origen no se publican: contienen información del proyecto y del cliente. En el repositorio solo está la representación de la topología, sin nombres de cliente ni direcciones IP.

No hay precios, métricas de desempeño ni capacidades que las fuentes no traigan. Las posiciones del mapa y de la escena son una representación, no un plano de instalación.

## Estructura

```
.
├─ index.html            estructura, portada, mapa, BOM, riesgos y overlay 3D
├─ assets/
│  ├─ styles.css         sistema visual completo (tema claro, responsive)
│  ├─ data.js            zonas, nodos, enlaces, riesgos, BOM y remediación
│  ├─ app.js             mapa 2D, panel, filtros, tabla y tarjetas
│  ├─ remediacion.js     modo «Resolver issues»
│  └─ escena3d.js        profundidad ligera: clona el mapa en capas con parallax
├─ README.md · LICENSE (MIT) · .gitignore · .nojekyll
```

## Ejecutar en local

No requiere instalación. Los scripts son clásicos, así que funciona abriendo `index.html`; si prefieres servirlo:

```bash
python -m http.server 8000
# http://127.0.0.1:8000/
```

## Publicar en GitHub Pages

1. **Settings → Pages**
2. **Source: Deploy from a branch**
3. **Branch `main`** · carpeta **`/ (root)`**
4. La URL queda: https://mrcastillof.github.io/atlas-red-seguridad-3d/

El `.nojekyll` ya está incluido.

## Comandos git

```bash
git init -b main
git add .
git commit -m "Atlas 3D: mapa y escena 3D de la red"
gh repo create atlas-red-seguridad-3d --public --source=. --remote=origin --push
```

## Límites

- Montaje ilustrativo sobre una topología de referencia; no es la red real de un cliente.
- La vista 3D es un efecto de profundidad sobre el mismo dibujo: no añade, quita ni renombra equipos.
- Sin backend, sin autenticación y sin conexión a equipos.

## Licencia

MIT. Ver [LICENSE](LICENSE).
