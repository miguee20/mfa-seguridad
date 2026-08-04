import { supabase } from './supabase';

export async function checkRateLimit(carnet: string) {
  const { data } = await supabase.from('login_attempts').select('*').eq('carnet', carnet).single();
  
  if (data && data.lockout_until) {
    const lockoutTime = new Date(data.lockout_until).getTime();
    const now = new Date().getTime();
    
    if (lockoutTime > now) {
      const diffMinutes = Math.ceil((lockoutTime - now) / 60000);
      return { 
        locked: true, 
        message: `Cuenta bloqueada por seguridad. Intente de nuevo en ${diffMinutes} minuto(s).` 
      };
    }
  }
  
  return { locked: false, data };
}

export async function recordFailedAttempt(carnet: string, record: any) {
  let newAttempts = (record?.failed_attempts || 0) + 1;
  let newLevel = record?.lockout_level || 0;
  let newLockoutUntil = record?.lockout_until;

  if (newAttempts === 3 && newLevel === 0) {
    newLevel = 1;
    newLockoutUntil = new Date(Date.now() + 5 * 60000).toISOString();
  } else if (newAttempts === 6 && newLevel === 1) {
    newLevel = 2;
    newLockoutUntil = new Date(Date.now() + 30 * 60000).toISOString();
  } else if (newAttempts > 6 && newLevel >= 1) {
    newLevel = 2;
    newLockoutUntil = new Date(Date.now() + 30 * 60000).toISOString();
  }

  await supabase.from('login_attempts').upsert({
    carnet,
    failed_attempts: newAttempts,
    lockout_level: newLevel,
    lockout_until: newLockoutUntil,
    last_attempt: new Date().toISOString()
  });

  let attemptsLeft = 3 - (newAttempts % 3);
  if (newAttempts % 3 === 0) attemptsLeft = 0;

  return {
    locked: attemptsLeft === 0,
    attemptsLeft,
    lockoutUntil: newLockoutUntil
  };
}

export async function clearFailedAttempts(carnet: string) {
  await supabase.from('login_attempts').delete().eq('carnet', carnet);
}
