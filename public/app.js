const API = `${location.protocol}//${location.hostname}:5000/api`;
const $ = (s)=>document.querySelector(s);
let token=localStorage.getItem("herway_token")||"";
let currentUser=null, allPlaces=[];
const esc=(s="")=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function api(path,opts={}) {
 const headers={"Content-Type":"application/json",...(opts.headers||{})};
 if(token)headers.Authorization=`Bearer ${token}`;
 const r=await fetch(API+path,{...opts,headers});
 const data=await r.json().catch(()=>({message:"Unexpected server response."}));
 if(!r.ok)throw new Error(data.message||"Request failed.");
 return data;
}
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600);}
function openModal(html){$("#modalBody").innerHTML=html;$("#modal").classList.remove("hidden");}
function closeModal(){$("#modal").classList.add("hidden");}
$("#closeModal").onclick=closeModal;$("#modal").addEventListener("click",e=>{if(e.target.id==="modal")closeModal();});
function authNav(){const b=$("#authNav");b.textContent=currentUser?`Hi, ${currentUser.name.split(" ")[0]} · Sign out`:"Sign in";b.onclick=()=>currentUser?logout():showAuth("login");}
function logout(){token="";currentUser=null;localStorage.removeItem("herway_token");authNav();toast("Signed out.");}
async function loadMe(){if(!token){authNav();return;}try{const d=await api("/auth/me");currentUser=d.user;}catch(e){logout();}authNav();}
async function loadPlaces(){
 try{const d=await api("/places");allPlaces=d.places;renderPlaces();}
 catch(e){$("#places").innerHTML=`<div class="empty">Could not load places. Is the backend and MongoDB running?<br><small>${esc(e.message)}</small></div>`;$("#placeCount").textContent="API unavailable";}
}
function renderPlaces(){
 const q=$("#search").value.toLowerCase(),cat=$("#category").value,sort=$("#sort").value;
 let list=allPlaces.filter(p=>(!cat||p.category.toLowerCase()===cat.toLowerCase())&&(`${p.name} ${p.address}`.toLowerCase().includes(q)));
 if(sort==="reviews")list.sort((a,b)=>a.name.localeCompare(b.name));
 $("#placeCount").textContent=`${list.length} places listed`;
 $("#places").innerHTML=list.length?list.map(p=>`<article class="place-card">
  <div class="place-top"><span class="place-icon">${p.category==="Cafe"?"☕":p.category==="Food court"?"🍽️":"🍴"}</span><span class="tag">${esc(p.category)}</span></div>
  <h3>${esc(p.name)}</h3><p class="place-address">⌖ ${esc(p.address)}</p>
  <p>${esc(p.description)}</p>
  <div class="place-meta"><span>Safety details: Not assessed</span><button class="text-btn" data-place="${p._id}">View details →</button></div>
 </article>`).join(""):`<div class="empty">No matching places found.</div>`;
 document.querySelectorAll("[data-place]").forEach(b=>b.onclick=()=>showPlace(b.dataset.place));
}
$("#search").addEventListener("input",renderPlaces);$("#category").addEventListener("change",renderPlaces);$("#sort").addEventListener("change",renderPlaces);
function showAuth(mode){
 const registering=mode==="register";
 openModal(`<p class="eyebrow">HERWAY COMMUNITY</p><h2>${registering?"Create contributor account":"Welcome back"}</h2>
 <p class="muted">Contributor access uses voluntary self-declaration. This is not identity or gender verification.</p>
 <form id="authForm">
 ${registering?'<label class="field">Your name<input name="name" required maxlength="80"></label>':''}
 <label class="field">Email<input type="email" name="email" required></label>
 <label class="field">Password<input type="password" name="password" required minlength="${registering?10:1}"></label>
 ${registering?'<label class="field-check"><input type="checkbox" name="declaration" required><span>I voluntarily self-declare that I am a woman and wish to contribute to the women-focused HerWay community. I understand this is not independently verified.</span></label>':''}
 <div id="authError"></div><button class="btn btn-primary wide" type="submit">${registering?"Create account":"Sign in"}</button></form>
 <p class="muted">${registering?'Already registered?':'New to HerWay?'} <button id="switchAuth" class="text-btn">${registering?"Sign in":"Create an account"}</button></p>`);
 $("#switchAuth").onclick=()=>showAuth(registering?"login":"register");
 $("#authForm").onsubmit=async e=>{
  e.preventDefault();const f=new FormData(e.target),payload={email:f.get("email"),password:f.get("password")};
  if(registering){payload.name=f.get("name");payload.womanSelfDeclared=f.get("declaration")==="on";}
  try{const d=await api(registering?"/auth/register":"/auth/login",{method:"POST",body:JSON.stringify(payload)});token=d.token;localStorage.setItem("herway_token",token);currentUser=d.user;authNav();closeModal();toast("You are signed in.");}
  catch(err){$("#authError").innerHTML=`<p class="error">${esc(err.message)}</p>`;}
 };
}
async function showPlace(id){
 try{
  const {place:p,reviews}=await api(`/places/${id}`);
  const rows=[["Lighting",p.lighting],["Crowd comfort",p.crowdComfort],["Staff conduct",p.staffConduct],["Transport access",p.transportAccess],["Washroom",p.washroom],["Prayer space",p.prayerSpace],["Female staff",p.femaleStaff],["Sanitary products",p.sanitaryProducts]];
  openModal(`<p class="eyebrow">${esc(p.category)} · SYLHET</p><h2>${esc(p.name)}</h2><p class="muted">${esc(p.address)}</p><p>${esc(p.description)}</p>
  <div class="notice"><b>Not a safety certification.</b> Current safety-related details have not been independently assessed. Confirm directly with the venue.</div>
  <div class="detail-list">${rows.map(([k,v])=>`<div><b>${k}</b>${esc(v||"Not confirmed")}</div>`).join("")}</div>
  <p class="muted">Source: <a target="_blank" rel="noopener" href="${esc(p.sourceUrl)}">Open public listing ↗</a> · Last checked ${esc(p.lastChecked||"not recorded")}</p>
  <h3>Published community reviews (${reviews.length})</h3>${reviews.length?reviews.map(r=>`<div class="review"><b>${esc(r.authorName)}</b> · ${esc(r.visitMonth)}<p>${esc(r.experience)}</p><small>Personal experience; not a safety guarantee.</small></div>`).join(""):'<p class="muted">No approved community reviews yet.</p>'}
  <button id="reviewBtn" class="btn btn-primary wide">Share your experience</button>`);
  $("#reviewBtn").onclick=()=>showReview(p);
 }catch(e){toast(e.message);}
}
function showReview(place){
 if(!currentUser){showAuth("login");toast("Sign in to submit a review.");return;}
 openModal(`<p class="eyebrow">COMMUNITY CONTRIBUTION</p><h2>Review ${esc(place.name)}</h2><p class="muted">Only registered users who made the women-contributor self-declaration may submit. Admin approval is required before publication.</p>
 <form id="reviewForm">
 <label class="field">When did you visit?<input name="visitMonth" type="month" required></label>
 ${[["lighting","Lighting"],["crowdComfort","Crowd comfort"],["staffConduct","Staff conduct"],["transportAccess","Transport access"],["washroom","Washroom"]].map(([k,l])=>`<label class="field">${l}<select name="${k}" required><option value="">Choose</option><option>Good</option><option>Average</option><option>Poor</option><option>Not observed</option></select></label>`).join("")}
 <label class="field">Your experience (do not include private information)<textarea name="experience" minlength="20" maxlength="1200" required></textarea></label>
 <label class="field-check"><input type="checkbox" name="anonymous" checked><span>Display my review anonymously as “HerWay contributor”.</span></label>
 <div id="reviewError"></div><button class="btn btn-primary wide">Submit for moderation</button></form>`);
 $("#reviewForm").onsubmit=async e=>{
  e.preventDefault();const f=new FormData(e.target),data={placeId:place._id,visitMonth:f.get("visitMonth"),lighting:f.get("lighting"),crowdComfort:f.get("crowdComfort"),staffConduct:f.get("staffConduct"),transportAccess:f.get("transportAccess"),washroom:f.get("washroom"),experience:f.get("experience"),anonymous:f.get("anonymous")==="on"};
  try{const d=await api("/reviews",{method:"POST",body:JSON.stringify(data)});openModal(`<h2>Thank you for contributing.</h2><p class="success">${esc(d.message)}</p><p class="muted">Your review is pending moderation and is not visible publicly yet.</p><button class="btn btn-primary wide" id="done">Close</button>`);$("#done").onclick=closeModal;}
  catch(err){$("#reviewError").innerHTML=`<p class="error">${esc(err.message)}</p>`;}
 };
}
async function showAdmin(){
 if(!currentUser||currentUser.role!=="admin"){toast("Admin account required.");return;}
 try{const d=await api("/admin/reviews");openModal(`<p class="eyebrow">ADMIN MODERATION</p><h2>Pending reviews (${d.reviews.length})</h2><div id="pendingList">${d.reviews.length?d.reviews.map(r=>`<div class="admin-row"><div><b>${esc(r.place?.name||"Place")}</b><br>${esc(r.author?.email||"Contributor")}<br><small>${esc(r.experience)}</small></div><div class="admin-actions"><button class="approve" data-id="${r._id}" data-status="published">Approve</button><button class="reject" data-id="${r._id}" data-status="rejected">Reject</button></div></div>`).join(""):'<p class="muted">No pending reviews.</p>'}</div>`);document.querySelectorAll("[data-status]").forEach(b=>b.onclick=async()=>{try{await api(`/admin/reviews/${b.dataset.id}`,{method:"PATCH",body:JSON.stringify({status:b.dataset.status})});showAdmin();}catch(e){toast(e.message);}});}
 catch(e){toast(e.message);}
}
function showAccountMenu(){
 if(!currentUser)return;
 openModal(`<p class="eyebrow">YOUR HERWAY ACCOUNT</p><h2>Hello, ${esc(currentUser.name)}</h2><p class="muted">${esc(currentUser.email)} · ${esc(currentUser.role)}</p><p class="muted">Women-contributor access: ${currentUser.womanSelfDeclared?"Self-declared":"Not applicable for admin"}</p>
 ${currentUser.role==="admin"?'<button id="adminOpen" class="btn btn-primary wide">Open review moderation</button>':''}
 <button id="logoutBtn" class="btn btn-light wide" style="margin-top:10px">Sign out</button>`);
 if($("#adminOpen"))$("#adminOpen").onclick=showAdmin;
 $("#logoutBtn").onclick=()=>{closeModal();logout();};
}
$("#authNav").onclick=()=>currentUser?showAccountMenu():showAuth("login");
async function init(){await loadMe();await loadPlaces();}
init();
