import crypto from 'node:crypto';

// Ephemeral previews never change credentials. Saved QA records stay separate.
export function createVerification({centers, brandByCenter, employeesByCenter}) {
  const sessions = new Map();
  function prune() { for (const [key, value] of sessions) if (value.expires <= Date.now()) sessions.delete(key); }
  return {
    async begin(actor, body, store) {
      if (actor?.role !== 'admin') throw new Error('Administrator access required.');
      prune();
      if (sessions.size >= 100) throw new Error('Too many verification sessions. Try again later.');
      if(body.mode==='view-account') {
        const subject=(await store.users()).find(user=>user.id===body.userId&&user.active);
        if(!subject) throw new Error('Select an active account.');
        const token=crypto.randomBytes(32).toString('hex');
        sessions.set(token,{actorId:actor.id,viewSubjectId:subject.id,expires:Date.now()+2*60*60*1000});
        console.info(JSON.stringify({event:'account_preview_started',actorId:actor.id,subjectId:subject.id,at:new Date().toISOString()}));
        return {token,username:subject.username};
      }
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
    async resolve(req, actor, store) {
      const token = req.headers['x-ffb-verification'];
      if (!token) return actor;
      prune();
      const entry = sessions.get(token);
      if(entry?.viewSubjectId) {
        if(actor?.role!=='admin'||entry.actorId!==actor.id) throw new Error('Administrator account preview expired.');
        const subject=(await store.users()).find(user=>user.id===entry.viewSubjectId&&user.active);
        if(!subject) throw new Error('The selected account is no longer active.');
        req.qa=true;req.accountPreview=true;
        return {id:subject.id,username:subject.username,role:subject.role,center:subject.center,employeeName:subject.employeeName,allowedCenters:subject.allowedCenters||[],mustChangePassword:false,qa:true};
      }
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
