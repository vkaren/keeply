# Beta de Keeply

Objetivo acordado para esta etapa, beta de Android e iOS y preparación del lanzamiento público. Cada corrección se guarda en un commit enfocado.

## Entornos

| Perfil      | Backend                       | App         | Esquema de enlaces |
| ----------- | ----------------------------- | ----------- | ------------------ |
| development | Supabase local                | Keeply Dev  | keeply-dev         |
| preview     | Proyecto remoto de pruebas    | Keeply Beta | keeply-preview     |
| production  | Proyecto remoto de producción | Keeply      | keeply             |

`com.keeply.app` es un identificador provisional. Definir `KEEPLY_APP_ID` con el identificador elegido por el titular antes de firmar builds. Los sufijos `.development` y `.preview` permiten instalar las variantes juntas. La configuración de producción exige identidad y backend explícitos.

Usar Node 24 y `npm ci`. Copiar `.env.example` a `.env` para desarrollo. Para Supabase local, instalar su CLI y Docker, ejecutar `supabase start`, `supabase db reset` y `supabase status`. Usar el URL y la clave pública locales. En un dispositivo físico, sustituir localhost por la dirección de la máquina accesible desde el teléfono. El visor de correo local permite abrir las confirmaciones y recuperaciones sin enviar correo real.

Crear dos proyectos Supabase independientes para pruebas y producción. En cada uno aplicar las migraciones después de revisar `supabase db push --remote --dry-run`, desplegar `catalog-search` y `account-delete`, configurar los secretos de proveedores y configurar SMTP con un remitente verificado. Hacer esta configuración desde las cuentas del titular y registrar el resultado de una entrega real.

Registrar `/auth/confirm` y `/auth/reset-password` con el esquema y los orígenes web de cada entorno en Auth Redirect URLs. Ejemplos para beta, `keeply-preview://auth/confirm` y `keeply-preview://auth/reset-password`. Conservar `{{ .ConfirmationURL }}` en las plantillas. Los enlaces generados con Expo Go requieren su origen específico, que se obtiene desde el enlace emitido durante la prueba.

En EAS, crear los entornos `development`, `preview` y `production`. Configurar en cada uno `KEEPLY_APP_ID`, `EAS_PROJECT_ID`, `EXPO_PUBLIC_SUPABASE_URL` y la clave pública correspondiente. `APP_VARIANT` está definido en cada perfil de `eas.json`. Las claves de proveedores y SMTP se configuran en Supabase. Las variables `EXPO_PUBLIC_` se incluyen en la app.

## Preparación de builds

1. Crear la cuenta Expo y vincular el proyecto con `eas init`. Registrar el UUID como `EAS_PROJECT_ID` en cada entorno.
2. Crear Apple Developer y Google Play Console y completar la verificación del titular. Revisar los identificadores antes de crear certificados o fichas.
3. Ejecutar `eas device:create` para registrar el iPhone de pruebas. Configurar las credenciales con `eas credentials`.
4. Ejecutar `eas build --platform android --profile preview` y `eas build --platform ios --profile preview`. La beta Android produce APK y la beta iOS usa distribución interna.
5. Instalar ambas builds y completar los recorridos de esta guía. La pantalla inicial se verifica en estas builds.
6. Conservar URL de build, versión, commit, perfil, backend, modelo y versión del sistema operativo para cada resultado. Registrar fallos con pasos y evidencia libre de datos personales.

Los recursos originales de `assets/` usan la paleta actual de Keeply. Se pueden regenerar con `node scripts/generate-branding.cjs`. Son la propuesta de identidad para la beta.

## Matriz de aceptación

| Área                    | Comprobación automatizada                                            | Validación restante                                                 |
| ----------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Registro y recuperación | Rutas de enlaces, errores y reenvío                                  | Entrega SMTP, enlaces vencidos y apertura en ambos teléfonos        |
| Sesión y cuentas        | Claves de borradores por cuenta, configuración de sesión persistente | Reinicio, renovación, cambio de cuenta y modo avión en móvil        |
| Biblioteca              | SQLite real con filtros combinados, paginación y cada ordenación     | Recorrido visual en ambos idiomas y teléfonos                       |
| Consumos                | SQLite real con creación, edición, eliminación, cascadas y recálculo | Confirmaciones y navegación en móvil                                |
| Reintentos              | Misma operación concurrente y repetida produce un consumo            | Interrupción después de guardar y antes de volver al detalle        |
| Fechas                  | Fechas imposibles, año bisiesto, mismo día y cambio de año           | Ejecutar con zonas UTC, Nueva York, Madrid y Kiritimati             |
| Importación             | Conserva fechas y datos privados, repetición sin duplicados          | Importación desde Perfil en una cuenta real                         |
| Privacidad              | Fixture SQL para cuentas, visibilidad y bloqueos                     | Validación completa con Supabase local y proyecto remoto de pruebas |
| Catálogos y red         | Contratos, respuestas inválidas y proveedores parciales existentes   | Errores reales, timeout y reintento en móvil                        |
| Accesibilidad e idiomas | Paridad de claves, etiquetas y estados de controles                  | VoiceOver, TalkBack, texto ampliado, teclado y pantalla pequeña     |
| Distribución            | Perfiles y configuración de entornos                                 | Firma, instalación, capturas y aceptación de la beta                |

Ejecutar `npm run check`. La suite SQLite usa el motor real disponible en Node 24. Ejecutar también `TZ=America/New_York npm run test:ci`, `TZ=Europe/Madrid npm run test:ci` y `TZ=Pacific/Kiritimati npm run test:ci`. El workflow de GitHub repite la suite en estas zonas y UTC cuando se publique el código.

Ejecutar `supabase test db` después de arrancar y migrar Supabase local para las pruebas pgTAP. Como comprobación adicional, `bash scripts/test-privacy-postgres.sh` usa PostgreSQL 16 aislado y un esquema mínimo de Auth para probar las políticas. Este último comando requiere los binarios PostgreSQL locales. El script destruye su propia base temporal al terminar.

## Recorridos físicos

Realizar cada recorrido en Android e iPhone, primero en español y después en inglés.

1. Crear una cuenta de prueba, confirmar el correo y abrir la app desde el enlace. Repetir con enlace vencido y reenvío. Recuperar la contraseña con la app cerrada y abierta.
2. Cerrar completamente la app, abrirla y comprobar la sesión. Dejarla en segundo plano, volver y probar una operación autenticada. Cerrar sesión y acceder con otra cuenta. Verificar bibliotecas, borradores y selecciones independientes.
3. Como invitado crear un título con portada y dos consumos. Iniciar sesión e importar desde Perfil. Repetir la importación y comprobar el contador. Los títulos de catálogo ya presentes en la cuenta se conservan y se omiten durante la importación.
4. Añadir un título manual y otro desde catálogo. Comprobar Completado y consumo inicial 1. Añadir otro con cero consumos. Combinar texto, tipo y estado, ordenar y revisar resultados vacíos. Revisar filtros de mes y año del historial.
5. Registrar dos consumos el mismo día y otro anterior. Editar la fecha más reciente y eliminar el más antiguo. Comparar estampilla de la portada, detalle, calendario y contadores. Pulsar Guardar rápidamente dos veces y reintentar tras un fallo.
6. Con dos cuentas, seguir al perfil público. Volver privado el perfil o contenido y recargar la actividad del seguidor. Probar bloqueo en ambos sentidos, eliminación y acceso directo por ID. Confirmar que notas y contexto privado están ocultos.
7. Desactivar la conexión al buscar, seguir, guardar perfil y recuperar contraseña. Comprobar mensaje, posibilidad de reintento y conservación del formulario. Los cambios locales permanecen en el dispositivo. La biblioteca local y la cola existente todavía requieren verificar cualquier sincronización remota completa antes de anunciarla.
8. Revisar cada pantalla con VoiceOver o TalkBack, texto grande y teclado visible. Confirmar acceso a botones, retorno y menú, etiquetas comprensibles y ausencia de textos cortados. Revisar icono y pantalla inicial.

## Condiciones de salida

La beta requiere instalación y recorridos principales aprobados en los dos dispositivos, correo operativo y resolución de fallos de pérdida de datos, duplicados o privacidad. Registrar cualquier resultado pendiente como pendiente.

El lanzamiento público requiere las cuentas y credenciales, materiales definitivos de `store-listings.md`, responsable y contacto de soporte, URLs públicas de privacidad y eliminación, formularios de datos y revisión de moderación de contenido social. Para las tiendas, consultar las políticas vigentes de Apple y Google. Google requiere una vía web de solicitud de eliminación para apps con cuentas. [Revisión de Apple](https://developer.apple.com/app-store/review/guidelines/), [eliminación de cuentas en Google Play](https://support.google.com/googleplay/android-developer/answer/13327111), [seguridad de datos en Google Play](https://support.google.com/googleplay/android-developer/answer/10787469).

La máquina actual carece de Docker, Supabase CLI, EAS CLI, cuentas de distribución y dispositivos conectados. La entrega de correos, builds firmadas, pruebas físicas, capturas de tienda y publicación quedan pendientes de esos recursos. La instalación reportó 22 vulnerabilidades moderadas, que requieren evaluación antes del lanzamiento público.
