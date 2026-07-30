# PRD: Sistema Web Responsive de Autenticación Multifactor (MFA) y Control de Acceso (RBAC)

## 0. Contexto y alcance importante

Este proyecto corresponde a la tarea universitaria de demostrar el proceso de **Identificación → Autenticación (3 factores) → Autorización**. No se requiere desarrollar funciones internas de la app: solo el flujo de acceso seguro.

**Nota sobre el enunciado:** la tarea original pide "aplicación de escritorio o móvil". Esta versión se construye como **web responsive mobile-first**, empaquetada además como **PWA instalable** (con manifest e ícono, "Añadir a pantalla de inicio"), para acercarse lo más posible al requisito de "aplicación móvil" incluso corriendo en navegador. **Antes de entregar, confirmar con el catedrático si una PWA instalable cumple el requisito**, o si exige explícitamente un build nativo/empaquetado. Si la respuesta es estricta, este mismo backend (API routes) puede ser reutilizado por una app nativa (React Native/Flutter) sin tocar la lógica de seguridad — que es justamente lo que va a intentar tu compañero por su lado.

## 1. Descripción General

Aplicación web full-stack, mobile-first, con flujo estricto de:
1. **Identificación** (usuario ingresa un identificador)
2. **Autenticación** con 3 factores reales obligatorios
3. **Autorización** basada en rol (mínimo 2 roles)

Tras el login exitoso, solo se muestra una pantalla de bienvenida con el rol. No hay funcionalidad interna más allá de eso.

## 2. Stack Tecnológico

Se usa **Next.js 14+ (App Router, TypeScript)** como framework full-stack único — evita separar backend/frontend en dos servidores, reduce tiempo de setup y es lo que mejor entienden los agentes de IA para generar código coherente de punta a punta.

| Capa | Tecnología | Por qué |
|---|---|---|
| Framework full-stack | **Next.js 14 (App Router) + TypeScript** | Frontend y backend (API Routes / Server Actions) en un solo proyecto, un solo `npm run dev` |
| Estilos | **Tailwind CSS** | Mobile-first por diseño, rápido de iterar |
| Base de datos | **Supabase (PostgreSQL gestionado)** + `@supabase/supabase-js` | DB en la nube ya lista, sin instalar/configurar Postgres local; consola visual para ver tablas y datos; se consulta directo con el SDK, sin necesidad de aprender un ORM nuevo |
| Hash de contraseñas | **bcrypt** (`bcryptjs`) | Estándar, simple, sin dependencias nativas problemáticas |
| Envío de OTP | **Nodemailer** + **Mailtrap** (sandbox) | Correos reales de prueba sin arriesgar spam/bloqueos de Gmail; cambiar a Gmail App Password es opcional |
| Biometría (factor "algo que soy") | **@simplewebauthn/server** + **@simplewebauthn/browser** | Es la librería de referencia para WebAuthn en Node; documentación y ejemplos abundantes, lo que le da a la IA generadora mucho mejor contexto que armar WebAuthn a mano |
| Sesión / Autorización | **JWT** (`jose` o `jsonwebtoken`) en cookie httpOnly | Simple, y permite leer el rol fácilmente en el frontend tras decodificar |
| PWA (opcional, refuerza "app móvil") | **next-pwa** o manifest manual | Permite "instalar" la web como app en el celular, con ícono propio |

No se usa Django (evita tener dos lenguajes/dos servidores) ni Express standalone (Next.js ya cubre esa capa con API Routes). Tampoco se usa Prisma: al ir directo con Supabase evitas aprender un ORM nuevo, y de paso tu compañero (si construye la app nativa) puede apuntar a la misma base de Supabase sin duplicar datos.

## 3. Diseño de Base de Datos (tablas en Supabase)

Se crean directamente en el **SQL Editor de Supabase** (o vía migración simple). El agente puede generar este script tal cual:

```sql
create table roles (
  id serial primary key,
  nombre text unique not null   -- 'Administrador' | 'Usuario'
);

create table usuarios (
  id uuid primary key default gen_random_uuid(),
  carnet text unique not null,
  email text not null,
  password_hash text not null,
  rol_id int references roles(id)
);

create table otp_tokens (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid references usuarios(id),
  codigo text not null,
  fecha_expira timestamptz not null,
  usado boolean default false
);

create table webauthn_credenciales (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid references usuarios(id),
  credential_id text unique not null,
  public_key bytea not null,
  counter int default 0
);
```

**Importante — Row Level Security (RLS):** Supabase activa RLS por defecto en tablas nuevas desde el dashboard, lo que bloquea las consultas si no hay políticas. Para este proyecto, todas las consultas se hacen **desde el backend (API Routes de Next.js) usando la Service Role Key**, que ignora RLS — es decir, no necesitas escribir políticas de RLS para que la demo funcione, siempre y cuando la Service Role Key nunca se use en el frontend (ver sección 9).

## 4. Flujo del Sistema

### Fase 1 — Identificación
- Frontend: formulario pidiendo **número de carnet** (o el identificador que definas: username/email/código de empleado — el enunciado da libertad, carnet está bien).
- Backend: busca el usuario. Si no existe → error claro ("Usuario no encontrado"), sin indicar si fue el carnet o algo más (buena práctica de seguridad, y se puede mencionar en la explicación oral).

### Fase 2 — Factor 1: Algo que sé (contraseña)
- Backend compara la contraseña ingresada contra `passwordHash` con `bcrypt.compare()` (nunca en texto plano).
- Si es correcta, se abre una sesión temporal (ej. cookie de "progreso MFA" firmada) que solo permite avanzar al siguiente factor, no acceder al sistema.

### Fase 3 — Factor 2: Algo que tengo (OTP por correo)
- Backend genera OTP de 6 dígitos, lo guarda con expiración (5–10 min), lo envía por correo real vía Nodemailer/Mailtrap.
- Frontend muestra pantalla de ingreso de código.
- Backend valida coincidencia y expiración; marca como usado tras validar (evita reuso).

### Fase 4 — Factor 3: Algo que soy (biometría vía WebAuthn)
- Frontend llama a `@simplewebauthn/browser` para disparar el sensor del dispositivo (huella/FaceID/Windows Hello).
- Backend genera el challenge, verifica la aserción con `@simplewebauthn/server` contra la `publicKey` guardada.
- **Nota de entorno:** WebAuthn requiere contexto seguro (`localhost` o HTTPS). Para la demo en `localhost` no hay problema.

### Fase 5 — Autorización
- Tras superar los 3 factores, backend emite JWT con `rol` embebido, en cookie httpOnly.
- Frontend lee el rol y redirige a pantalla final: **"Acceso autorizado — Rol: [Administrador/Usuario]"**, centrada y clara.
- Botón funcional de **Cerrar sesión** (limpia cookie/JWT).

## 5. Datos de prueba (seed)

Script de seed en TypeScript plano (`scripts/seed.ts`, ejecutado con `tsx` o `ts-node`) que usa el cliente de `@supabase/supabase-js` (con la Service Role Key) para insertar directo en las tablas:

- Carnet `112233` — Rol: Administrador — correo de prueba con contraseña y credencial WebAuthn registrable en la demo.
- Carnet `998877` — Rol: Usuario — mismo esquema.

El registro de la credencial WebAuthn (huella/FaceID) no se puede "seedear" de antemano porque depende del dispositivo real: el flujo debe incluir una pantalla/endpoint de **registro de biometría** la primera vez que el usuario pasa por el factor 3 (o un mini flujo de "enrolamiento" antes de la demo).

## 6. Guion de Demostración (mapeado 1 a 1 con la rúbrica)

| # | Paso de la rúbrica | Qué se muestra en la app |
|---|---|---|
| 1 | Identificación de un usuario | Ingresar carnet `112233`, sistema lo reconoce y avanza |
| 2 | Intento con usuario inexistente | Ingresar carnet inválido (ej. `000000`) → error "Usuario no encontrado" |
| 3 | Validación de algo que sé | Ingresar contraseña correcta → avanza a OTP |
| 4 | Validación de algo que tengo | Revisar correo (Mailtrap), ingresar el OTP recibido → avanza a biometría |
| 5 | Validación de algo que soy | Disparar sensor biométrico del dispositivo/navegador, aprobar → avanza |
| 6 | Intento de autenticación incorrecto | Repetir con contraseña incorrecta u OTP incorrecto/expirado → error, no avanza |
| 7 | Autenticación exitosa | Completar los 3 factores en orden con el usuario `112233` |
| 8 | Determinación del rol | Backend decodifica JWT, extrae `rol: Administrador` |
| 9 | Acceso autorizado según el rol | Pantalla: "Acceso autorizado — Rol: Administrador" |
| 10 | Cierre de sesión | Botón "Cerrar sesión" limpia la cookie/JWT y regresa a Fase 1 |

Repetir opcionalmente con el usuario `998877` para mostrar el rol "Usuario".

## 7. Entorno y Control de Versiones

- Proyecto único (Next.js), no hace falta separar carpetas de frontend/backend — pero sí mantener orden interno (`/app`, `/lib`, `/scripts`).
- Git desde cero, comandos pensados para `cmd`:
  ```
  git init
  git add .
  git commit -m "feat(setup): inicializa proyecto Next.js con Supabase y Tailwind"
  ```
- **Conventional commits obligatorio**, formato `tipo(ámbito): qué se hizo`. Ejemplos:
  - `feat(auth): implementa validación de contraseña con bcrypt`
  - `feat(otp): agrega envío de correo con nodemailer`
  - `feat(webauthn): integra registro y verificación biométrica`
  - `feat(rbac): emite JWT con rol y protege pantalla de bienvenida`
  - `fix(ui): corrige responsive de pantalla de login en móvil`
  - `docs: agrega guion de demostración`

## 8. Variables de entorno y credenciales de terceros

Todo va en un archivo `.env.local` en la raíz del proyecto (Next.js lo carga automático; **nunca se sube a Git** — agregarlo a `.gitignore` desde el primer commit).

| Variable | De dónde la sacas | Para qué sirve |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Panel de Supabase → tu proyecto → **Settings → API** → "Project URL" | Conectarte a tu proyecto de Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Mismo panel → "anon / public key" | Clave pública, segura de exponer en frontend si algún día lo necesitas (aquí casi no se usa, porque todo pasa por el backend) |
| `SUPABASE_SERVICE_ROLE_KEY` | Mismo panel → "service_role key" (**secret**, no la públiques) | La usa el backend (API Routes) para leer/escribir en las tablas ignorando RLS |
| `JWT_SECRET` | Tú la inventas: una cadena larga y random, ej. generarla con `openssl rand -base64 32` | Firmar y verificar el JWT de sesión tras pasar los 3 factores |
| `SMTP_HOST` | Panel de **Mailtrap** → tu inbox de pruebas → "SMTP Settings" | Servidor SMTP para enviar el correo con el OTP |
| `SMTP_PORT` | Mismo panel de Mailtrap | Puerto SMTP (usualmente 2525 o 587) |
| `SMTP_USER` | Mismo panel de Mailtrap | Usuario SMTP |
| `SMTP_PASS` | Mismo panel de Mailtrap | Contraseña SMTP |
| `SMTP_FROM` | La inventas tú, ej. `no-reply@tu-proyecto.com` | Remitente que aparece en el correo del OTP |
| `NEXT_PUBLIC_RP_ID` | `localhost` en desarrollo | "Relying Party ID" que exige WebAuthn — debe coincidir con el dominio donde corre la app |
| `NEXT_PUBLIC_RP_NAME` | La inventas tú, ej. `MFA Demo URL` | Nombre que el navegador muestra al pedir la huella/FaceID |

**Resumen de qué cuentas necesitas crear antes de empezar:**
1. Cuenta en [supabase.com](https://supabase.com) → crear un proyecto nuevo (gratis) → correr el SQL de la sección 3 → copiar las 3 keys de arriba.
2. Cuenta en [mailtrap.io](https://mailtrap.io) → crear un "inbox" de sandbox (gratis) → copiar las credenciales SMTP. (Alternativa: Gmail con un "App Password" si prefieres correos reales en tu bandeja, pero Mailtrap es más rápido para demo y no arriesga que Gmail bloquee el envío por "actividad sospechosa".)

Cuando tengas esas cuentas creadas, me pasas las keys (o las pegas tú directo en el `.env.local`, nunca en el chat si te da desconfianza) y seguimos con el prompt para que el agente arranque el proyecto.

## 9. Criterios de aceptación

El código debe compilar y levantar con `npm run dev`, permitiendo probar en vivo, sin pasos manuales adicionales, los 10 puntos de la sección 6. El diseño debe ser mobile-first (probarse achicando el viewport / DevTools modo responsive, o desde el celular en la misma red local).