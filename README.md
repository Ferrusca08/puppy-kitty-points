# Good Puppy & Good Kitty Points

Un sistema de puntos compartido para dos: un perrito y un gatito que se ponen más felices (y la página más alegre) mientras más puntos tienen. Los puntos se canjean por premios en la tiendita.

- Cada quien entra con su propia contraseña; nadie se puede dar puntos a sí mismo.
- Botones de un toque: +1, +5, +10 y −1, −5, −10.
- Avisos en tiempo real con sonido y notificaciones del navegador.
- Se instala en el celular como app (Agregar a pantalla de inicio).

## Configuración

1. **Firebase** (console.firebase.google.com):
   - Crea un proyecto.
   - Build → **Firestore Database** → Crear base de datos (modo producción).
   - Build → **Authentication** → Sign-in method → activa **Anónimo**.
   - Firestore → **Reglas**: pega el contenido de `firestore.rules` y publica.
   - Configuración del proyecto → Tus apps → **Web**: copia el `firebaseConfig` a `firebase-config.js`.
   - Authentication → Settings → **Dominios autorizados**: agrega `ferrusca08.github.io`.
2. **GitHub Pages**: Settings → Pages → Deploy from a branch → `main` / root.

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | La app completa (interfaz, mascotas en SVG, lógica) |
| `backend.js` | Adaptador a Firestore + autenticación anónima |
| `firebase-config.js` | La configuración web de tu proyecto de Firebase |
| `firestore.rules` | Reglas de seguridad de la base de datos |
| `manifest.webmanifest`, `icon-*.png` | Para instalarla como app |

## Nota de seguridad

Las contraseñas se guardan con PBKDF2 (150 000 iteraciones, sal aleatoria). Es un candado entre la pareja, no seguridad de banco: cualquiera con la URL puede iniciar sesión de forma anónima y, con conocimientos técnicos, leer o escribir en la base de datos dentro de lo que permiten las reglas.
