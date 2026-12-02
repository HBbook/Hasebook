import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {getFirestore, collection, doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, onSnapshot, query, orderBy, limit} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import {getAuth, signInAnonymously, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
const C=window.HZ_CONFIG||{};
if(!C.firebase||!C.firebase.apiKey||/여기에/.test(C.firebase.apiKey)){ window.__hzReady(null) }
else {
  const app=initializeApp(C.firebase); const fs=getFirestore(app); const auth=getAuth(app);
  const wrapDoc=s=>({id:s.id,exists:s.exists(),data:()=>s.exists()?s.data():undefined,metadata:{fromCache:s.metadata.fromCache,hasPendingWrites:s.metadata.hasPendingWrites}});
  const wrapQ=s=>({docs:s.docs.map(wrapDoc),size:s.size,empty:s.empty,metadata:{fromCache:s.metadata.fromCache,hasPendingWrites:s.metadata.hasPendingWrites}});
  const err=e=>{const c=String(e&&e.code||''); const o=new Error(e&&e.message||'오류'); o.code=/permission/.test(c)?'invalid_argument':/quota|exhausted/.test(c)?'quota_exceeded':'unavailable'; return o};
  const mkDoc=ref=>({id:ref.id,path:ref.path,
    get:async()=>wrapDoc(await getDoc(ref)),
    set:async d=>{try{await setDoc(ref,d)}catch(e){throw err(e)}},
    update:async d=>{try{await updateDoc(ref,d)}catch(e){throw err(e)}},
    delete:async()=>{try{await deleteDoc(ref)}catch(e){throw err(e)}},
    onSnapshot:(n,x)=>onSnapshot(ref,s=>n(wrapDoc(s)),e=>x&&x(err(e))),
    collection:p=>mkCol(collection(ref,p))});
  const mkQ=(q,base)=>({
    orderBy:(f,d)=>mkQ(query(q,orderBy(f,d||'asc')),base),
    limit:n=>mkQ(query(q,limit(n)),base),
    onSnapshot:(n,x)=>onSnapshot(q,s=>n(wrapQ(s)),e=>x&&x(err(e))),
    get:async()=>{const {getDocs}=await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js'); return wrapQ(await getDocs(q))}});
  const mkCol=ref=>Object.assign(mkQ(ref,ref),{path:ref.path,doc:id=>mkDoc(id?doc(ref,id):doc(ref)),add:async d=>{try{return mkDoc(await addDoc(ref,d))}catch(e){throw err(e)}}});
  const db={collection:p=>mkCol(collection(fs,p)),doc:p=>mkDoc(doc(fs,p))};
  const admins=(C.adminEmails||[]).map(s=>String(s).toLowerCase());
  let started=false;
  onAuthStateChanged(auth,async u=>{
    if(!u){ try{await signInAnonymously(auth)}catch(e){ console.warn(e); if(!started){started=true; window.__hzReady({db,user:null})} } return }
    const isAdm=!!(u.email&&u.emailVerified&&admins.includes(u.email.toLowerCase()));
    const user={id:async()=>u.uid,me:async()=>({id:u.uid}),isOwner:async()=>isAdm,canEdit:async()=>isAdm,can:async()=>true,profiles:async()=>({})};
    window.HZ_ADMIN={isAdmin:isAdm,email:u.email||'',login:async()=>{await signInWithPopup(auth,new GoogleAuthProvider()); location.reload()},logout:async()=>{await signOut(auth); location.reload()}};
    if(!started){started=true; window.__hzReady({db,user})}
  });
}
