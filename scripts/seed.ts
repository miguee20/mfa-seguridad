import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';
import * as dotenv from 'dotenv';
import path from 'path';

// Load .env.local manually for the script
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Faltan variables de entorno NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function main() {
  console.log("Iniciando seed de base de datos...");

  // 1. Insert Roles
  console.log("Insertando roles...");
  const { data: adminRole, error: roleError1 } = await supabase
    .from('roles')
    .upsert({ id: 1, nombre: 'Administrador' }, { onConflict: 'nombre' })
    .select()
    .single();

  const { data: userRole, error: roleError2 } = await supabase
    .from('roles')
    .upsert({ id: 2, nombre: 'Usuario' }, { onConflict: 'nombre' })
    .select()
    .single();

  if (roleError1 || roleError2) {
    console.error("Error insertando roles:", roleError1 || roleError2);
    return;
  }

  // 2. Hash passwords
  const passwordHashAdmin = await bcrypt.hash('admin123', 10);
  const passwordHashUser = await bcrypt.hash('user123', 10);

  // 3. Insert Users
  console.log("Insertando usuarios de prueba...");
  const { error: userError1 } = await supabase
    .from('usuarios')
    .upsert({
      carnet: '112233',
      email: 'migueelsaalguero@gmail.com',
      password_hash: passwordHashAdmin,
      rol_id: adminRole.id
    }, { onConflict: 'carnet' });

  const { error: userError2 } = await supabase
    .from('usuarios')
    .upsert({
      carnet: '998877',
      email: 'migueelsaalguero@gmail.com',
      password_hash: passwordHashUser,
      rol_id: userRole.id
    }, { onConflict: 'carnet' });

  if (userError1 || userError2) {
    console.error("Error insertando usuarios:", userError1 || userError2);
    return;
  }

  console.log("¡Seed completado con éxito!");
  console.log("Usuarios creados:");
  console.log("- Carnet: 112233 | Pass: admin123 | Rol: Administrador");
  console.log("- Carnet: 998877 | Pass: user123  | Rol: Usuario");
}

main().catch(console.error);
