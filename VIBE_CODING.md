# Proceso de Vibe Coding

Este documento registra cómo se construyó la aplicación con asistencia de IA: los prompts
principales, las iteraciones, las decisiones técnicas y los desafíos encontrados.

## 1. Concepción del proyecto

**Prompt inicial:** solicitar una aplicación de delivery basada en el plan de negocio de
un restaurante real (Kerico Grillhouse), a partir de su propuesta técnica en PDF.

**Iteración:** la propuesta original describía un sistema completo con WhatsApp Cloud API,
Socket.IO, Cloudflare Workers y 304 horas de desarrollo. Se evaluó su alcance frente a los
requisitos de la actividad y se redujo a una versión factible:

- Next.js 16 con Route Handlers en lugar de Express.
- Pedido con colonia en lugar de geolocalización.
- Pedido por WhatsApp con un enlace `wa.me` en lugar de la API oficial de Meta, que requiere
  verificación de negocio y plantillas aprobadas.

**Decisión:** la propuesta original tenía inconsistencias (suma de montos y horas), así que
los datos se tomaron solo como referencia y se validaron contra las imágenes del menú.

## 2. Recolección de datos

**Prompts:** cargar imágenes del menú y pedir extraer productos y precios.

**Iteraciones:**
- La primera lectura dejó nombres provisionales (por ejemplo, "Burrito"). Se confirmaron
  con el cliente antes de cargarlos.
- Las reglas de precio de tacos (presentaciones de 4 y 6 uds, doble tortilla por
  presentación) se confirmaron con el restaurante antes de modelarlas.
- Las coordenadas del restaurante se obtuvieron a partir del enlace de Google Maps.

**Desafío:** el enlace corto de Google Maps no permitía leer las coordenadas de forma
confiable. Se resolvió pidiendo al usuario copiarlas directamente desde el mapa.

**Desafío:** no se contaba con una lista de colonias. Se generó una lista de ejemplo con
distancias aproximadas (Haversine con factor de corrección 1.3), marcada como pendiente de
validación.

## 3. Modelo de datos y datos semilla

**Prompt:** generar los datos semilla en TypeScript a partir de las zonas, tarifas y menú.

**Decisión:** precios guardados en centavos (enteros) para evitar errores de punto flotante.

**Desafío:** las opciones "Doble tortilla" y "Sí" se repetían en varios productos, lo que
generaba ids duplicados en la base de datos. Se resolvió con ids compuestos
(`padre:opcion`), validados por el script de seed con una verificación de unicidad.

## 4. Esquema y lógica de precios

**Prompt:** diseñar el esquema en Supabase y la lógica de cálculo en el servidor.

**Decisiones:**
- Tablas separadas para menú, opciones, elecciones, zonas, colonias, pedidos y líneas.
- RLS activado en todas las tablas. El backend escribe pedidos con la service role key.
- `pricing.ts` es una función pura sin acceso a base de datos, para poder probarla.
- El cliente no envía precios: el servidor los toma del catálogo.

## 5. Route Handler de pedidos

**Prompt:** crear `POST /api/orders` con validación de entrada.

**Desafío:** Supabase no ofrece transacciones en su cliente de JavaScript. Si falla el guardado
de las líneas, el endpoint borra el encabezado del pedido para no dejar pedidos vacíos.
La mejora futura es una función SQL (RPC) que guarde todo en una transacción.

**Desafío:** la documentación incluida en Next 16 indica que, con Cache Components activado,
la exportación `runtime` debe eliminarse. El build fallaba por este motivo y se corrigió.

## 6. Pruebas

**Prompt:** generar pruebas unitarias para el cálculo de precios con Vitest.

**Resultado:** 23 pruebas que cubren tacos, opciones, validaciones, envíos y que el
cliente no pueda alterar el total.

**Desafío:** Vitest 5 requiere `@types/node` 22 o superior, y el proyecto tenía la versión 20.
Se actualizó a la 22, que es LTS, y se alinearon Node 22 en el entorno.

## 7. Dependencias y entorno

**Desafío:** instalar dependencias produjo un conflicto de peer dependencies (ERESOLVE).
Se resolvió alineando `@types/node` con la versión que exigen las herramientas, en lugar de
forzar la instalación con `--legacy-peer-deps`.

## 8. Frontend: menú y carrito

**Prompts:** construir la página de menú consumiendo una API interna, con carrito persistente
y estados de carga y error.

**Iteraciones:**
- Primero se separó la carga de datos del servidor (`loadMenu`) de la ruta HTTP
  (`GET /api/menu`), para que la lógica se pueda reutilizar.
- La lógica del carrito se escribió como funciones puras (`lib/cart.ts`) con sus pruebas,
  y el estado global quedó en un proveedor de React.
- Los totales del carrito son informativos. El total real lo recalcula el servidor al crear el pedido.

**Desafío:** leer `localStorage` dentro de un `useEffect` con `setState` disparaba la regla
`react-hooks/set-state-in-effect` de ESLint. Se resolvió con `useSyncExternalStore`, que es
el mecanismo recomendado para leer almacenamiento externo y además evita diferencias de
hidratación entre servidor y navegador.

**Desafío:** en Next 16, `error.tsx` recibe la prop `retry` y no `reset`, como indica la
documentación incluida en el proyecto. Se consultó antes de escribir el componente.

**Desafío:** con Cache Components activado, una ruta que consulta la base de datos durante el
build falla o se precarga. Se resolvió llamando a `connection()` al inicio de `GET /api/menu`,
lo que indica que la respuesta depende de cada petición.

**Pruebas:** 18 pruebas adicionales para el carrito (combinación de líneas, límites de
cantidad, claves estables y datos dañados en `localStorage`). En total hay 41 pruebas.

## 9. Checkout

**Prompts:** crear el checkout con selección de colonia, cálculo de envío por zona y envío del
pedido a la API, con validación y estados de error.

**Revisión contra la propuesta:** al preparar el formulario se comparó con el documento técnico
original. La propuesta exige referencias obligatorias para domicilio, y el endpoint de pedidos
no lo validaba. Se corrigió en el servidor, porque la validación del navegador solo mejora la
experiencia y no sustituye a la del backend.

**Decisiones:**
- Las reglas (validación, tarifa visible y construcción del pedido) son funciones puras en
  `lib/checkout.ts`, con 11 pruebas. El formulario solo las usa.
- El total del checkout es estimado. El servidor calcula el total real con la colonia que
  recibe, así que un envío alterado en el navegador no cambia el cobro.
- Al confirmar, el carrito se vacía y el código de seguimiento aparece en la misma pantalla.
  La página de seguimiento aún no existe, así que no se redirige a una ruta sin contenido.

**Desafío:** la lista de colonias llega de la API, así que el formulario muestra un estado de
carga y permite reintentar si falla la petición. Si el carrito está vacío, el checkout no permite
enviar un pedido.

## 10. Seguimiento y cocina

**Prompts:** crear el seguimiento del pedido para el cliente y una vista de cocina que cambie
los estados, con protección de acceso.

**Decisiones:**
- Las transiciones de estado son una función pura (`lib/order-status.ts`) con 11 pruebas. El
  servidor las valida en cada cambio, así que la interfaz no puede saltarse el flujo.
- Un pick-up no pasa por "En camino" y un domicilio no se marca entregado sin pasar por esa
  etapa. Estas reglas viven en el servidor, no solo en la pantalla.
- El cambio de estado usa comparación optimista: solo se actualiza si el estado sigue siendo el
  que se leyó. Si dos personas cambian el mismo pedido, la segunda recibe un aviso para
  recargar en vez de sobrescribir el cambio.
- La cocina se protege con una clave compartida (`KITCHEN_TOKEN`), comparada en tiempo
  constante. Si la variable no está configurada, el acceso queda bloqueado. Esto es una
  simplificación: la propuesta original describía roles completos, que se dejan para una
  segunda fase.
- Se decidió no usar WebSockets (Socket.IO) para la cocina. En Vercel las conexiones
  persistentes no son prácticas, así que la vista consulta la lista cada 10 segundos. Para
  un restaurante pequeño el retraso es aceptable.
- El seguimiento muestra la colonia y el tiempo estimado, pero no la referencia de la dirección,
  siguiendo la propuesta de privacidad.

**Desafíos:**
- Next prerenderizaba `/pedido/[codigo]` y fallaba porque el parámetro de la ruta se leía fuera de
  `Suspense`. Se resolvió envolviendo la lectura en un límite de `Suspense`, la solución que
  indica la propia documentación del build.
- La validación de la clave de cocina se probó con 5 casos, incluido el de variable de entorno
  vacía, para confirmar que falla cerrado.

## 11. Horario y enlace de WhatsApp

**Decisiones:**
- **Horario en el servidor.** La validación vive en `POST /api/orders` (y el aviso en `/menu`
  es informativo). Sin esta regla, cualquiera podía hacer pedidos a cualquier hora.
- **Zona horaria del restaurante.** El horario se evalúa en `America/El_Salvador`, no en la zona
  del servidor. Un servidor en Vercel está en otra zona horaria, así que usar la hora local del
  servidor habría dado horarios incorrectos. Hay una prueba que lo verifica.
- **Apertura incluida, cierre excluido.** A las 10:00 p. m. ya no se aceptan pedidos.
- **WhatsApp con enlace `wa.me`.** La confirmación ofrece enviar el pedido por WhatsApp con el
  mensaje ya escrito (código, nombre, entrega, total y enlace de seguimiento). No se usa la API
  de Meta: requiere verificación del negocio y plantillas aprobadas, y el enlace cubre la
  necesidad del cliente sin esa dependencia.

**Por qué se hicieron los dos en paralelo:** ambos son reglas de negocio pequeñas y bien
delimitadas. El horario es una validación del servidor de pocas líneas; el enlace de WhatsApp
es una función pura con pruebas y un botón. Ninguno requirió dependencias nuevas.

**Pruebas:** 12 pruebas nuevas (horario, formato de horas, codificación del enlace y contenido
del mensaje). Total: 80.

## Anexo A. Prompts principales (en orden)

**Herramienta de IA:** Claude (Anthropic), usado en el chat web durante todo el desarrollo. El
código se generó y revisó por iteraciones: cada respuesta se probó en el equipo del desarrollador
y los errores que aparecieron se pasaron de vuelta a la IA.

| # | Prompt (resumido del original) | Resultado y iteración |
|---|---|---|
| 1 | Crear una app de delivery basada en el plan de negocio de Kerico Grillhouse, a partir de su propuesta técnica en PDF. | Reducción del alcance de la propuesta (304 h) a una versión factible con Next.js 16. |
| 2 | Revisar las imágenes del menú y extraer productos y precios. | Confirmación de reglas con el cliente: tacos por presentación, doble tortilla, horario. |
| 3 | Calcular distancias desde el punto de Kerico, con Google Maps o sin API. | Se eligió Haversine con factor 1.3 y colonias de ejemplo marcadas para validación. |
| 4 | Generar el archivo de datos semilla en TypeScript con zonas, colonias y menú. | Precios en centavos; ids compuestos para opciones repetidas. |
| 5 | Diseñar el esquema en Supabase y la lógica de precios en el servidor. | RLS, funciones puras de precios y validación de entradas con Zod. |
| 6 | Crear el script de seed idempotente. | Corrección de ids duplicados detectada al revisar el seed. |
| 7 | Generar pruebas unitarias con Vitest para el cálculo de precios. | 23 pruebas; Vitest exigió actualizar `@types/node` a la 22. |
| 8 | Completar el repositorio: proyecto Next.js 16, commits y zip. | Se corrigieron la ruta `runtime` (Cache Components) y el conflicto de dependencias. |
| 9 | Construir menú y carrito con estados de carga y error. | `useSyncExternalStore` en lugar de `setState` en efecto, por la regla de ESLint. |
| 10 | Construir el checkout con colonias, tarifa y envío del pedido. | Se agregó la validación de referencias para domicilio en el servidor. |
| 11 | Construir seguimiento del pedido y vista de cocina con protección. | Reglas de transición en el servidor; Suspense para el prerender de `/pedido`. |
| 12 | Agregar validación de horario y enlace de WhatsApp. | Horario evaluado en zona de El Salvador; enlace `wa.me` en lugar de la API de Meta. |
| 13 | Diagnosticar errores de configuración local (variables, permisos de Supabase, botón de checkout). | Permisos de `service_role` agregados al esquema; botón del carrito habilitado. |
| 14 | Revisar el proyecto contra la rúbrica y agregar estados de error y carga faltantes. | `error.tsx` en `/cocina` y `/carrito`; `loading.tsx` en `/carrito` y `/checkout`. |

## Resumen de decisiones técnicas

| Decisión | Motivo |
|---|---|
| Next.js 16 con Route Handlers | Requisito de la actividad; una sola base de código |
| Supabase | Base PostgreSQL con plan gratuito y RLS |
| Precios en centavos | Evitar errores de punto flotante |
| Cálculo de total en el servidor | El cliente no puede manipular precios ni envíos |
| Colonias en lugar de mapas | Sin costo por consulta y sin enviar ubicación exacta a terceros |
| Pedido por enlace `wa.me` | Mantiene WhatsApp como canal sin depender de verificación de Meta |
| Código de seguimiento UUID | Evita que se adivinen pedidos de otros clientes |
