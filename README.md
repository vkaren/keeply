# Keeply

Aplicación móvil para guardar y llevar el historial de libros, películas,
series, juegos y anime.

## Estado actual

Base inicial con Expo SDK 58, React Native, TypeScript en modo estricto y
Expo Router. Incluye una pantalla de bienvenida y una ruta para páginas no
encontradas. Las funcionalidades de biblioteca se implementarán en las tareas
siguientes.

## Requisitos

- Node.js 24 (la versión se indica en `.nvmrc`).
- npm.
- Un dispositivo con Expo Go compatible con SDK 58, o un emulador Android / simulador iOS.
- Para usar el simulador iOS se necesita macOS con Xcode.

## Desarrollo

```sh
nvm install
nvm use
npm ci
npm start
```

Desde el servidor de desarrollo puedes abrir la aplicación en un dispositivo.
También están disponibles estos comandos:

```sh
npm run android
npm run ios
npm run web
```

La opción web permite previsualizar la base durante el desarrollo. El objetivo
del producto sigue siendo iOS y Android.

## Estructura

- `app/_layout.tsx`: navegación raíz de Expo Router.
- `app/index.tsx`: pantalla inicial.
- `app/+not-found.tsx`: tratamiento de rutas inexistentes.
- `app.json`: configuración de Expo y esquema de enlaces `keeply://`.
- `tsconfig.json`: configuración de TypeScript.

`package-lock.json` se versiona para reproducir las instalaciones con `npm ci`.
No se necesitan credenciales externas para ejecutar esta base.

## Dependencias

La auditoría inicial del 2 de diciembre de 2026 reporta tres alertas moderadas
en la cadena `expo → @expo/fingerprint → minimatch`. No se aplicó
`npm audit fix --force`, porque propone bajar Expo a SDK 52. Revisar la
actualización de esta dependencia antes de publicar la aplicación.
