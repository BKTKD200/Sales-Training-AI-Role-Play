import crypto from 'node:crypto';

// Ephemeral, admin-bound previews: no accounts, credentials or training rows created.
export function createVerification({centers, brandByCenter, employeesByCenter}) {
  const sessions = new Map();
  function prune() { for (const [key, value] of sessions) if (value.expires <= Date.now()) sessions.delete(key); }
  return {
    async begin(actor, body, store) {
      if (actor?.role !== 'admin') throw new Error('Administrator access required.');
      prune();
      if (sessions.size >= 100) throw new Error('Too many verification sessions. Try again later.');
      if(body.mode==='account') {
        const subject=(await store.users()).find(user=>user.id===body.userId&&user.active);
        if(!subject) throw new Error('Select an active account.');
        const token=crypto.randomBytes(32).toString('hex');
        sessions.set(token,{subjectId:subject.id,expires:Date.now()+2*60*60*1000});
        return {token,username:subject.username};
      }
      if (!['admin','manager','trainer'].includes(body.role) || !centers.includes(body.center)) throw new Error('Select a role and configured center.');
      const employeeName = employeesByCenter[body.center]?.includes(body.employeeName) ? body.employeeName : 'Verification staff';
      const assigned = body.role === 'manager' ? [...new Set(body.allowedCenters || [body.center])] : [];
      if (body.role === 'manager' && (!assigned.length || !assigned.includes(body.center) || assigned.some(center => !centers.includes(center) || brandByCenter[center] !== brandByCenter[body.center]))) throw new Error('Select assigned centers within one brand, including the selected center.');
      const existing = body.role === 'trainer' ? (await store.users()).find(user => user.role === 'trainer' && user.center === body.center && user.employeeName === employeeName && user.active) : null;
      const user = {id: existing?.id || `verification-${crypto.randomUUID()}`, username:'Verification preview', role:body.role, center:body.center, employeeName, allowedCenters:assigned, mustChangePassword:false};
      const token = crypto.randomBytes(32).toString('hex');
      sessions.set(token, {actorId:actor.id, user, expires:Date.now()+2*60*60*1000});
      return {token};
    },
    resolve(req, actor) {
      const token = req.headers['x-ffb-verification'];
      if (!token) return actor;
      prune();
      const entry = sessions.get(token);
      if(entry?.subjectId && entry.subjectId===actor?.id) {
        req.qa=true;
        return {...actor,qa:true};
      }
      if (actor?.role !== 'admin' || !entry || entry.actorId !== actor.id) throw new Error('Verification session expired. Return to your admin account and start again.');
      req.verification = true;
      return {...entry.user};
    },
  };
}
