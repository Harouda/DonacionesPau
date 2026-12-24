# Quiosco de donaciones para mezquitas

**Un waqf: gratis para cualquier mezquita, sin cuotas ni porcentajes.** Cualquier
centro puede usarlo, copiarlo y mejorarlo.

Es una iniciativa personal y todavía un **prototipo**: funciona con pagos simulados y aún no
está instalado en ninguna mezquita. [Ver la demo](https://donaciones-pau.vercel.app).

Se busca gente que quiera ayudar: ver [Colaborar](#colaborar).

- El dinero va directo a la cuenta de SumUp de cada mezquita. No pasa por nosotros.
- No guarda datos de los donantes.
- La mezquita solo paga lo que no depende de este proyecto: la tablet, el lector, la
  comisión de SumUp y el alojamiento si no es gratuito.

¿Quieres ponerlo en tu mezquita? Empieza por [el modo demo](#probar-sin-lector-modo-demo) y
sigue con [cómo adaptarlo](#adaptarlo-a-otra-mezquita).

## Cómo funciona

Quiosco de donaciones para una tablet colgada en la pared. El donante toca una
cantidad en la tablet y acerca su tarjeta, móvil o reloj a un lector **SumUp Solo**
colocado al lado. La tablet no cobra: solo muestra la pantalla y le dice al lector
cuánto cobrar.

```
Tablet (esta web)  ──►  /api (servidor)  ──►  SumUp  ──►  lector Solo
```

## Qué hace falta

- Una cuenta de SumUp y un lector **Solo** (el Air no sirve: no admite cobros por API).
- El Solo con wifi y enchufado siempre.
- Un sitio donde alojar la web y `/api` con HTTPS (Vercel vale, o cualquier hosting Node).
- La tablet con un navegador en modo quiosco (recomendado: Fully Kiosk Browser).

## Probar sin lector (modo demo)

Necesita Node 20.12 o superior. No hay dependencias que instalar.

```bash
cp .env.example .env      # ya trae SUMUP_DEMO=true
npm start                 # http://localhost:4242
```

Los pagos se simulan y se aprueban a los 3 segundos. El panel de cuentas está en
`/admin.html` (en demo, con cifras inventadas). `npm test` pasa las pruebas. Para ver cada pantalla sin
pasar por el flujo: `/#preview=pay`, `/#preview=thanks`, `/#preview=keypad`.

## Puesta en marcha con el Solo

1. **Clave de API.** En me.sumup.com → Ajustes → Para desarrolladores → Claves de API,
   crea una clave. Apunta también tu código de comercio (Merchant Code).
2. **Affiliate key.** En developer.sumup.com → Affiliate Keys, crea una y apunta la
   clave y el identificador de aplicación que le pongas.
3. **Rellena `.env`** con `SUMUP_API_KEY`, `SUMUP_MERCHANT_CODE`, `SUMUP_AFFILIATE_KEY`
   y `SUMUP_APP_ID`.
4. **Vincula el lector.** En el Solo: cierra sesión si la hay (Ajustes → Acerca de →
   Cerrar sesión), conéctalo al wifi y entra en Conexiones → API → Conectar. Aparece
   un código que caduca a los 5 minutos:
   ```bash
   node scripts/pair-reader.js CODIGO
   ```
   Copia la línea `SUMUP_READER_ID=rdr_…` que imprime a `.env`.
5. **Clave del quiosco.** Inventa una clave larga y ponla en `KIOSK_TOKEN`. Sin ella el
   servidor se niega a cobrar: es lo que impide que cualquiera lance cobros desde fuera.
6. **Clave de la junta.** Inventa otra clave, de 16 caracteres o más, y ponla en
   `ADMIN_TOKEN`. Es la que abre el panel de cuentas; la de la tablet no sirve.
7. **Quita el modo demo** (`SUMUP_DEMO=false`) y prueba en local con `npm start`
   abriendo `http://localhost:4242/?key=TU_CLAVE`. Haz una donación real de 1 €.

## Publicar

**Vercel:** importa el repositorio tal cual. Los archivos de `api/` se publican como
funciones y el resto como web estática. Copia las variables de `.env` en
Settings → Environment Variables y vuelve a desplegar.

**Otro hosting Node:** `npm start` (usa la variable `PORT`).

## Preparar la tablet

1. Abre **una vez** `https://TU-DOMINIO/?key=TU_CLAVE`. La clave queda guardada en la
   tablet y desaparece de la dirección.
2. En Fully Kiosk Browser pon `https://TU-DOMINIO/` como página de inicio y activa el
   modo quiosco, pantalla siempre encendida y recarga automática si se pierde la red.
3. Deja la tablet enchufada.

Si la pantalla muestra «Tablet sin autorizar», repite el paso 1. El indicador de arriba
a la derecha dice si el lector está listo.

## Cuentas para la junta

`https://TU-DOMINIO/admin.html` pide la clave `ADMIN_TOKEN` y muestra el total, las
donaciones por día y por causa, y descarga un CSV para Excel. No hay base de datos: todo
sale del historial de SumUp. Las cifras son brutas (sin descontar la comisión), restan las
devoluciones y no incluyen efectivo. No guarda ni muestra datos de los donantes.

## Adaptarlo a otra mezquita

Todo lo propio de cada centro está en `kiosk.config.json`: nombre, logo, contacto,
cantidades, idiomas y causas. Cada mezquita usa su propia cuenta de SumUp, así que el
dinero va directo a ella. Cada una necesita su propio despliegue.

**Causas:** pon `"enabled": true` en las que quieras ofrecer; con una sola, la pantalla no
pregunta. Activa Zakat solo si la junta va a llevar ese dinero aparte. Si cambias el nombre
en español de una causa, en las cuentas aparecerá como una causa nueva.

## Variables

| Variable | Para qué |
|---|---|
| `SUMUP_API_KEY` | Clave de API de SumUp |
| `SUMUP_MERCHANT_CODE` | Código de comercio |
| `SUMUP_READER_ID` | ID del Solo vinculado (`rdr_…`) |
| `SUMUP_AFFILIATE_KEY`, `SUMUP_APP_ID` | Affiliate key y su identificador de app |
| `KIOSK_TOKEN` | Clave secreta de la tablet (obligatoria en modo real) |
| `ADMIN_TOKEN` | Clave del panel de cuentas, mínimo 16 caracteres |
| `MAX_AMOUNT` | Donación máxima en euros (por defecto 1000) |
| `SUMUP_DEMO` | `true` simula los pagos si no hay credenciales de SumUp |
| `PORT` | Puerto del servidor local (por defecto 4242) |

## Archivos

- `kiosk.config.json` — nombre, cantidades, idiomas y causas.
- `index.html`, `styles.css`, `script.js`, `i18n.js` — la pantalla del quiosco.
- `admin.html`, `admin.css`, `admin.js` — el panel de cuentas.
- `api/` — `status`, `checkout`, `checkout-status`, `cancel`, `report`.
- `lib/sumup.js` — configuración y llamadas a SumUp.
- `lib/causes.js`, `lib/report.js` — causas y cálculo de las cuentas.
- `kiosk-server.js` — servidor local sin dependencias.
- `scripts/pair-reader.js` — vincula el Solo.

## Cambiar cosas habituales

- **Cantidades de los botones:** `amounts` en `kiosk.config.json`; `suggested` es la que sale destacada.
- **Textos e idiomas:** `i18n.js`.
- **Imagen de fondo:** `images/noche-*.webp` y `images/alba-*.webp`. Se generan con `scripts/escena.html`.
- **Requisitos del Solo:** firmware 3.3.39 o superior (se actualiza solo con wifi).

## Colaborar

Hacen falta una primera mezquita que quiera probarlo, un lector SumUp Solo para las pruebas
con pagos reales, y personas que revisen los textos en catalán, francés y árabe. Abre un *issue* o un *pull request* en
[GitHub](https://github.com/Harouda/DonacionesPau). Antes de enviar código, pasa `npm test`.

## Licencia

Copyright © 2026 Mohamed y colaboradores.

El código es software libre bajo la [GNU Affero General Public License v3](LICENSE) o, si lo
prefieres, cualquier versión posterior. Puedes usarlo, modificarlo y compartirlo. Si
distribuyes una versión modificada, o la ofreces a otros por internet, tienes que darles
también su código con esta misma licencia. Se ofrece sin ninguna garantía.

«Mezquita de ejemplo» y su logo son de muestra: cámbialos por los de tu centro en
`kiosk.config.json`.
