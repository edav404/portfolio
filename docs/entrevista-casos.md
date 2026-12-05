# Guion de entrevista: casos de estudio de Vaulto y Encorely

Objetivo: reunir el contenido real para `caseStudy` en `content/projects.ts`. Nada de esto se publica hasta que lo confirmes. Responde con hechos verificables; si no sabes una cifra, di «no lo sé» (no se redondea ni se estima). El repositorio es público: no incluyas datos personales de terceros, claves ni detalles internos que no quieras exponer.

Cada pregunta indica entre corchetes el campo de `caseStudy` que llena (ver la sección final).

## Vaulto

Lo que el sitio ya dice hoy (corrígelo si es inexacto o está incompleto):

- Qué es: app de finanzas personales offline-first para Colombia y LATAM: cuentas, movimientos, deudas y pagos en una sola vista que responde «¿con lo que tengo y lo que falta, llego o no llego?».
- Reto: la información financiera vive dispersa entre notas, Excel y apps bancarias, y la app debe funcionar sin señal sin perder ni duplicar datos al sincronizar.
- Solución: arquitectura offline-first con almacenamiento local cifrado (SQLite + SQLCipher), sincronización con PowerSync sobre Supabase, políticas RLS obligatorias y deudas bidireccionales (yo debo / me deben).
- Tu rol: cofundador y desarrollador. Cocreado con lmilo (ambos cofundadores).
- Estado: en desarrollo, 2026.
- Tecnologías: Expo, React Native, TypeScript, SQLite, SQLCipher, PowerSync, Supabase, PostgreSQL.

Preguntas:

1. Problema y para quién: ¿quién es la persona que la usa (describe un caso concreto) y qué hacía antes de Vaulto? ¿Qué falla en las alternativas que conocías? [problem]
2. Por qué: ¿por qué lo construyeron ustedes y por qué ahora? ¿Qué pasa si esa persona no tiene la app? [problem]
3. Rol y equipo: ¿qué partes hiciste tú y cuáles lmilo? ¿Cuántas personas, desde cuándo, y cómo se repartieron decisiones de producto y de código? [role]
4. Decisión 1 (por ejemplo offline-first): ¿qué decidieron, qué alternativas descartaron y por qué? ¿Qué costo tuvo? [decisions]
5. Decisión 2 (por ejemplo sincronización con PowerSync sobre Supabase): ¿qué otras opciones evaluaron y qué las descartó? [decisions]
6. Decisión 3 (por ejemplo cifrado local, RLS o el modelo de deudas bidireccionales): ¿qué alternativa quedó fuera y qué riesgo aceptaron? [decisions]
7. Stack y arquitectura en dos líneas: cómo fluye un dato desde que se captura sin señal hasta que queda en Postgres. [stack]
8. Resultados verificables, sin redondear: ¿qué puedes demostrar hoy (usuarios, pruebas, tiempos, cobertura, fechas de entrega, tamaño del código)? Para cada dato: valor exacto, cómo se mide y desde cuándo. Si aún no hay métricas, dilo. [results]
9. Qué harías distinto y qué sigue: errores o deuda técnica reconocidos, y los siguientes hitos reales (sin fechas inventadas). [learnings]
10. Capturas y acceso público: ¿qué capturas existen (pantalla, idioma, fecha), puedes mostrar datos de ejemplo sin información real, y hay texto alternativo claro para cada una? ¿El código o la app son públicos (repositorio, TestFlight, Play Store) o no? [gallery, links]

## Encorely

Lo que el sitio ya dice hoy (corrígelo si es inexacto o está incompleto):

- Qué es: app para encontrar con quién ir al próximo concierto: calificas canciones, marcas a qué concierto vas y ves quién más va con gustos parecidos.
- Reto: conectar a personas por afinidad musical real, cuidando la privacidad y la seguridad de las conversaciones.
- Solución: ADN musical a partir de calificaciones, radar de «quién más va», match mutuo solo con un concierto en común y chat cifrado de extremo a extremo.
- Tu rol: cocreador y desarrollador. Cocreado con lmilo y jdicans (este último con crédito menor).
- Estado: en desarrollo, 2026.
- Tecnologías: Expo, React Native, TypeScript, .NET, PostgreSQL, Kafka, SignalR, Docker.

Preguntas:

1. Problema y para quién: ¿quién es la persona que ve un concierto sin con quién ir? Describe un caso concreto y qué hace hoy en su lugar. [problem]
2. Por qué: ¿por qué un match por concierto y no por gustos en general? ¿De dónde salió la idea? [problem]
3. Rol y equipo: ¿qué hiciste tú, qué lmilo y qué jdicans? ¿Quién decidió producto y quién backend/móvil? [role]
4. Decisión 1 (por ejemplo match mutuo solo con un concierto en común): ¿qué alternativas descartaron y por qué? [decisions]
5. Decisión 2 (por ejemplo chat cifrado de extremo a extremo con SignalR): ¿qué otras opciones evaluaron y qué compromisos aceptaron en privacidad? [decisions]
6. Decisión 3 (por ejemplo .NET + Kafka + PostgreSQL en Docker): ¿por qué esa arquitectura y qué alternativa más simple se descartó? [decisions]
7. Stack y arquitectura en dos líneas: cómo viaja una calificación o un mensaje del móvil a los demás servicios. [stack]
8. Resultados verificables, sin redondear: ¿qué puedes demostrar hoy (usuarios de prueba, conciertos cargados, latencias medidas, pruebas automatizadas, fechas de hitos)? Valor exacto, cómo se mide y desde cuándo. Si no hay métricas, dilo. [results]
9. Qué harías distinto y qué sigue: aprendizajes concretos (por ejemplo sobre complejidad innecesaria o seguridad) y siguientes hitos reales. [learnings]
10. Capturas y acceso público: ¿qué capturas hay (sin datos de personas reales), con qué texto alternativo? ¿El código o la app son públicos o se mantienen privados? [gallery, links]

## Cómo se carga

Cuando entregues las respuestas, el contenido se pasa a `caseStudy` en `content/projects.ts` (todo en `{ es, en }`; yo propongo la traducción y tú la validas):

| Respuesta | Campo de `caseStudy` | Notas |
| --- | --- | --- |
| Preguntas 1 y 2 | `problem` | Un texto corto; el reto breve actual sigue en `challenge`. |
| Pregunta 3 | `role` | Reparto real del trabajo; la línea corta sigue en `myRole`. |
| Preguntas 4, 5 y 6 | `decisions[]` | Cada una es `{ title, body }`: la decisión y, en el cuerpo, la alternativa descartada y el porqué. Mínimo 1. |
| Pregunta 7 | `stack` | Dos líneas de arquitectura; la lista de herramientas sigue en `technologies`. |
| Pregunta 8 | `results[]` | `{ label, value?, note? }`: `value` solo con cifra exacta y verificable; `note` para cómo se mide o desde cuándo. |
| Pregunta 9 | `learnings` | Qué harías distinto y qué sigue. |
| Pregunta 10 (capturas) | `gallery[]` | `{ src, alt, caption? }`; los archivos van en `public/` (por ejemplo `public/projects/<slug>/`) y el `alt` en ambos idiomas. |
| Pregunta 10 (público) | `links[]` (campo existente) | Solo si hay repositorio o demo públicos. |

Al cargarlo, los tests de `tests/unit/case-study.test.ts` verifican: sin textos vacíos en es/en, al menos una decisión y que cada captura exista en `public/`.
