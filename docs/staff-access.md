# Acceso al POS y al CMS

El acceso se hace en `/login`, con correo y contraseña de Supabase Auth. Supabase guarda un hash irreversible, no una contraseña cifrada que la app pueda recuperar. La app usa cookies `HttpOnly`, `SameSite=Lax` y `Secure` en producción. Usar HTTPS en producción.

| Rol | Acceso |
| --- | --- |
| `operator` | POS y sus API operativas |
| `admin` | POS, alta y consulta de usuarios en `/pos/users`, y CMS en `/admin` con su API |

El rol se lee de `app_metadata.app_role`, que el usuario no puede editar. Una cuenta autenticada sin rol no tiene acceso. La tienda pública no requiere iniciar sesión.

## Activación

1. Configura `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` en el mismo proyecto. La última variable es privada y solo se usa en el servidor.
2. Desactiva el registro abierto en **Authentication → Providers / Sign Up** de Supabase. Crea la primera cuenta administrativa desde **Authentication → Users**, con correo verificado y una contraseña fuerte.
3. En el SQL Editor, sustituye el UUID por el que muestra Supabase para esa cuenta y asígnale el rol:

   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
     || '{"app_role":"admin"}'::jsonb
   where id = '<UUID del primer administrador>'::uuid;
   ```

4. Aplica [la migración de permisos](../supabase/migrations/20270103_restrict_staff_data_to_server.sql) antes de exponer la aplicación. Mantiene RLS y revoca el acceso directo a las tablas privadas del POS y CMS desde `anon` y `authenticated`.
5. Inicia sesión en `/pos` con la cuenta administrativa y abre **Usuarios** para dar de alta al personal. Entrega la contraseña inicial por un canal privado. Para cambiar roles, restablecer contraseñas o desactivar cuentas, usa Supabase Auth por ahora.

Comprueba también con una cuenta operadora que puede entrar al POS pero no al CMS ni al módulo de usuarios. En una ventana sin sesión, las páginas privadas deben redirigir a `/login` y sus API deben responder `401`.
