# JW Programas

Aplicación web para programar las asignaciones de la congregación: reunión de entre semana, fin de semana y discursos públicos, tareas (acomodadores, audio y video, micrófonos), salidas al servicio, limpieza y mantenimiento. Varios encargados trabajan a la vez, cada uno con permiso para sus áreas. Funciona en PC, iPad y celular.

## Qué hace

- **Semana:** todo el programa en una pantalla, con el avance de cada área.
- **Asignar:** la lista muestra primero a quien lleva más tiempo sin esa asignación y avisa si está fuera o ya tiene algo en la misma reunión.
- **Completar:** llena los espacios vacíos de una o varias semanas; se puede deshacer.
- **Programa de entre semana:** se pega el texto de la Guía de actividades y se separan las partes, minutos y canciones.
- **Pendientes:** lo que falta por completar, por área y fechas; se puede copiar como texto.
- **Personas:** asignaciones que puede tener cada quien, grupo, teléfono y fechas en que no está disponible.
- **Avisos:** mensaje de WhatsApp listo por persona; marca a quién ya se avisó y si algo cambió después.
- **Discursos:** temas, última fecha en que se presentó cada uno y su estado (disponible, pausado, cancelado, versión revisada) con carta, notas e historial.
- **Imprimir:** programas y tareas, en papel o PDF, y asignaciones S-89, 4 por hoja (el PDF del formulario se carga en la app; no viene en el repositorio).
- **Ajustes:** reuniones, tareas, grupos, encargados, respaldo, actividad y actualizaciones desde GitHub.

## Instalación en HestiaCP

1. **Web → Agregar dominio web:** `jwp.axti.mx`. Activa SSL (Let's Encrypt) y Forzar HTTPS.
2. **BD → Agregar base de datos.** Anota nombre, usuario y contraseña (Hestia les agrega prefijo).
3. Sube a `public_html` **el contenido** de la carpeta `app/` (borra antes el `index.html` de Hestia).
4. Copia `config.example.php` como `config.php` y escribe los datos de la base de datos.
5. Abre `https://jwp.axti.mx/install.php`, crea el administrador y después borra `install.php`.

Requisitos: PHP 8.1 o más nuevo con `pdo_mysql`, `mbstring`, `zip` y `curl`; MariaDB 10.3+ o MySQL 5.7+. En cPanel o Plesk los pasos son los mismos. Con Docker: copia `.env.example` como `.env`, cambia las contraseñas y ejecuta `docker compose up -d --build` (puerto 8090).

## Primeros pasos

1. **Ajustes → Congregación:** días, horarios y tareas.
2. **Personas:** agrega a cada uno y marca sus asignaciones.
3. **Ajustes → Encargados:** crea los accesos.

## Actualizaciones

La app lee `app/version.json` y `CHANGELOG.md` de la rama `main` de `axtisistemas/jwp`. Para publicar una versión:

```bash
python3 tools/version.py 0.2.0   # cambia la versión en todos los archivos
# agrega los cambios a CHANGELOG.md y súbelo a GitHub
```

Numeración: `0.2.1` → `0.2.2` para correcciones y ajustes pequeños; `0.2.x` → `0.3.0` para funciones nuevas; `1.0.0` cuando la congregación ya la use en forma y, después, solo para cambios grandes.

En **Ajustes → Actualizaciones** se elige si se instala sola o pregunta. Antes de instalar respalda los archivos y se puede regresar a la versión anterior.

## Privacidad

El repositorio no debe contener datos de personas: los CSV, los respaldos y `config.php` están en `.gitignore`.

---

Diseñado con ❤️ por [AXTI Sistemas](https://www.axti.mx)
