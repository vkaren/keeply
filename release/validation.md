# Resultados de preparación de beta

Validación local realizada el 18 de diciembre de 2026 con Node 24.20.0. Consultar el historial de Git para identificar los cambios de esta etapa.

| Comprobación                             | Resultado                                                                  |
| ---------------------------------------- | -------------------------------------------------------------------------- |
| TypeScript y Jest                        | 13 suites, 44 pruebas aprobadas                                            |
| Fechas, historial y SQLite en Nueva York | 3 suites, 11 pruebas aprobadas                                             |
| Fechas, historial y SQLite en Madrid     | 3 suites, 11 pruebas aprobadas                                             |
| Fechas, historial y SQLite en Kiritimati | 3 suites, 11 pruebas aprobadas                                             |
| PostgreSQL 16 temporal                   | 10 comprobaciones de privacidad aprobadas con esquema mínimo de Auth       |
| Exportación Expo                         | Bundles de Android, iOS y web generados                                    |
| Dependencias Expo                        | Compatibilidad comprobada con el mapa local del SDK                        |
| Recursos gráficos                        | Icono PNG 1024 × 1024 opaco y marca PNG transparente generados y revisados |
| Formato y diferencias                    | Prettier en archivos modificados y `git diff --check`                      |

Las pruebas SQLite ejecutan SQL real para filtros combinados, paginación, consumos, recálculo e importación. Las pruebas PostgreSQL verifican actividad pública, edición ajena, privacidad de notas y contexto, propietarios de consumos, visibilidad de perfil y contenido, bloqueos en ambos sentidos y eliminación del contenido original.

La configuración de Supabase local y el fixture pgTAP están preparados. La prueba con la pila completa de Supabase está pendiente porque esta máquina carece de Docker y Supabase CLI. La migración nueva debe aplicarse al proyecto de pruebas y verificarse allí antes de publicar.

Las cuentas Expo/EAS, Apple y Google todavía están pendientes. También quedan pendientes la entrega real de correo mediante SMTP, las builds firmadas, instalación y recorridos en Android e iPhone, accesibilidad con lectores de pantalla, capturas de tienda y las URLs definitivas de soporte, privacidad y eliminación.

Los borradores de las fichas y políticas requieren los datos del titular y la configuración efectiva de producción. `com.keeply.app` es provisional. El icono es una propuesta original basada en la paleta actual. Se oscureció el naranja de botones y textos para mejorar el contraste.

La instalación de dependencias reportó 22 vulnerabilidades moderadas. La revisión de compatibilidad Expo utilizó el mapa local porque la comprobación de versiones en línea estaba deshabilitada. La aceptación de la beta y la publicación continúan pendientes de las validaciones externas descritas en `README.md`.
