/* Fiche d'adhésion BAF – logique du formulaire (validation, collecte, envoi). Réglages : js/config.js */
var TO=(window.BAF_CONFIG||{}).to||'chrysatallogho@gmail.com';
var EMAILJS_CONFIG=(window.BAF_CONFIG||{}).emailjs||{};
var EMAILJS={
  publicKey:EMAILJS_CONFIG.publicKey||EMAILJS_CONFIG.key||'',
  serviceId:EMAILJS_CONFIG.serviceId||EMAILJS_CONFIG.service||'',
  templateId:EMAILJS_CONFIG.templateId||EMAILJS_CONFIG.template||''
};

(function(){
'use strict';
var $=function(i){return document.getElementById(i)};
var form=$('f'),msg=$('msg'),sendBtn=document.querySelector('.submit');
var mailtoResult=null;
var isSending=false;
var sendError='';
var LEGACY_DRAFT='baf_fiche_brouillon';

/* ---------- utilitaires ---------- */
function clean(s){return String(s||'').replace(/\s+/g,' ').trim()}
function strip(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
function titleCase(s){return clean(s).toLowerCase().replace(/(^|[\s\-'’])([a-zà-ÿ])/g,function(m,a,b){return a+b.toUpperCase()})}
function sentence(s){s=clean(s);return s?s.charAt(0).toUpperCase()+s.slice(1):s}
function digits(s){return String(s||'').replace(/\D/g,'')}
function groupDigits(n){return n.replace(/\B(?=(\d{3})+(?!\d))/g,' ')}
function pad(n){return n<10?'0'+n:''+n}
function todayISO(){var d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function fmtDate(s){if(!s)return '';var p=s.split('-');return p[2]+'/'+p[1]+'/'+p[0]}
var NAME_RE=/^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ '’\-]*$/;
function fmtPhone(raw){
  var plus=/^\s*\+/.test(raw),d=digits(raw);
  if(!d)return '';
  if(plus&&d.indexOf('241')===0)return '+241 '+d.slice(3).replace(/(\d)(?=(\d{2})+$)/g,'$1 ');
  if(plus)return '+'+d;
  return d.replace(/(\d)(?=(\d{2})+$)/g,'$1 ');
}

/* ---------- règles par champ ---------- */
var FIELDS={
  nom:{label:'Nom',required:true,
    normalize:function(v){return clean(v).toUpperCase()},
    validate:function(v){if(v.length<2)return 'Le nom doit contenir au moins 2 lettres.';if(!NAME_RE.test(v))return 'Utilisez uniquement des lettres, espaces, tirets ou apostrophes.';if(v.length>60)return 'Nom trop long (60 caractères maximum).'}},
  prenom:{label:'Prénom',required:true,
    normalize:titleCase,
    validate:function(v){if(v.length<2)return 'Le prénom doit contenir au moins 2 lettres.';if(!NAME_RE.test(v))return 'Utilisez uniquement des lettres, espaces, tirets ou apostrophes.';if(v.length>60)return 'Prénom trop long (60 caractères maximum).'}},
  dn:{label:'Date de naissance',
    normalize:function(v){return v},
    validate:function(v){if(!v)return;var y=+v.slice(0,4);if(v>todayISO())return 'La date de naissance ne peut pas être dans le futur.';if(y<1900)return 'Date de naissance invalide.'}},
  ln:{label:'Lieu de naissance',
    normalize:titleCase,
    validate:function(v){if(v&&v.length>80)return 'Texte trop long (80 caractères maximum).'}},
  prof:{label:'Profession',
    normalize:sentence,
    validate:function(v){if(v&&v.length>80)return 'Texte trop long (80 caractères maximum).'}},
  tel:{label:'Téléphone',required:true,
    normalize:fmtPhone,
    validate:function(v){var d=digits(v);if(!/^\+?[\d ]+$/.test(v))return 'Le numéro ne doit contenir que des chiffres (et + au début).';if(d.length<8)return 'Numéro trop court (8 chiffres minimum).';if(d.length>15)return 'Numéro trop long (15 chiffres maximum).'}},
  quartier:{label:'Quartier / Village',
    normalize:titleCase,
    validate:function(v){if(v&&v.length>80)return 'Texte trop long (80 caractères maximum).'}},
  urg:{label:"Personne à contacter en cas d'urgence",
    normalize:function(v){return clean(v)},
    validate:function(v){if(!v)return;if(!/[A-Za-zÀ-ÿ]{2,}/.test(v))return 'Indiquez le nom de la personne.';if(digits(v).length<8)return 'Ajoutez aussi son numéro de téléphone (8 chiffres minimum).';if(v.length>120)return 'Texte trop long (120 caractères maximum).'}},
  cot:{label:'Montant de la cotisation',
    normalize:function(v){var d=digits(v);return d?groupDigits(String(parseInt(d,10)))+' FCFA':''},
    validate:function(v){if(!v)return;if(parseInt(digits(v),10)<=0)return 'Le montant doit être supérieur à 0.';if(digits(v).length>10)return 'Montant trop élevé.'}},
  sig:{label:"Signature de l'adhérent",required:true,
    normalize:function(v){return titleCase(v)},
    validate:function(v){
      if(v.length<3)return 'Tapez votre nom complet pour signer.';
      var s=strip(v),n=strip(clean($('nom').value)),p=strip(clean($('prenom').value));
      if(n&&p&&(s.indexOf(n)<0||s.indexOf(p)<0))return 'La signature doit contenir votre prénom et votre nom.'}},
  bur:{label:'Date et Signature du Bureau',
    normalize:clean,
    validate:function(v){if(v&&v.length>80)return 'Texte trop long (80 caractères maximum).'}},
  eng:{label:'Engagement',required:true,checkbox:true,
    validate:function(v){if(!v)return "Vous devez accepter l'engagement pour envoyer la fiche."}}
};
var ORDER=['nom','prenom','dn','ln','prof','tel','quartier','urg','cot','sig','bur','eng'];

/* ---------- messages d'erreur sous chaque champ ---------- */
function errBox(id){
  var el=$('err_'+id);
  if(!el){el=document.createElement('div');el.id='err_'+id;el.className='err';el.setAttribute('role','alert');
    var host=$(id).closest('label')||$(id);var anchor=FIELDS[id].checkbox?$(id).closest('.eng'):$(id);anchor.insertAdjacentElement('afterend',el);
    $(id).setAttribute('aria-describedby',el.id)}
  return el;
}
function getValue(id){var f=FIELDS[id],el=$(id);return f.checkbox?el.checked:el.value}
function check(id,normalize){
  var f=FIELDS[id],el=$(id),val=getValue(id),err;
  if(!f.checkbox){val=normalize?f.normalize(val):clean(val);if(normalize&&el.value!==val)el.value=val}
  if(f.required&&(f.checkbox?!val:!val))err=f.checkbox?f.validate(val):'Ce champ est obligatoire.';
  else if(!f.checkbox&&val===''&&!f.required)err=undefined;
  else err=f.validate(val);
  var box=errBox(id);box.textContent=err||'';
  el.classList.toggle('invalid',!!err);el.setAttribute('aria-invalid',err?'true':'false');
  return err?id:null;
}

/* ---------- gestion de chaque champ ---------- */
ORDER.forEach(function(id){
  var el=$(id),f=FIELDS[id];
  errBox(id);
  el.addEventListener(f.checkbox?'change':'blur',function(){check(id,true)});
  if(!f.checkbox)el.addEventListener('input',function(){
    if(el.classList.contains('invalid'))check(id,false);
    if(id==='nom'||id==='prenom'){if($('sig').value)check('sig',false)}
  });
});
$('dn').max=todayISO();$('dn').min='1900-01-01';
$('nom').setAttribute('autocapitalize','characters');
['prenom','ln','quartier','sig'].forEach(function(i){$(i).setAttribute('autocapitalize','words')});
$('tel').setAttribute('inputmode','tel');
$('cot').setAttribute('inputmode','numeric');

/* Saisie selon le type : alphabétique, numérique ou alphanumérique. */
['nom','prenom','ln','prof','quartier','sig'].forEach(function(id){
  $(id).setAttribute('inputmode','text');
  $(id).addEventListener('input',function(){
    var cleaned=this.value.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ '’\-]/g,'');
    if(cleaned!==this.value)this.value=cleaned;
  });
});
['urg','bur'].forEach(function(id){
  $(id).setAttribute('inputmode','text');
  $(id).addEventListener('input',function(){
    var cleaned=this.value.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ0-9 '’\-+().,:\/]/g,'');
    if(cleaned!==this.value)this.value=cleaned;
  });
});
$('tel').addEventListener('input',function(){
  var leadingPlus=/^\s*\+/.test(this.value);
  var cleaned=(leadingPlus?'+':'')+this.value.replace(/[^0-9 ]/g,'').replace(/^\s+/,'');
  if(cleaned!==this.value)this.value=cleaned;
});
$('cot').addEventListener('input',function(){
  var cleaned=this.value.replace(/\D/g,'');
  if(cleaned!==this.value)this.value=cleaned;
});
$('cot').addEventListener('focus',function(){this.value=digits(this.value)});

var limits={nom:60,prenom:60,dn:10,ln:80,prof:80,tel:16,quartier:80,urg:120,cot:10,sig:120,bur:80};
ORDER.forEach(function(id){if(limits[id]&&$(id).type!=='checkbox')$(id).setAttribute('maxlength',limits[id])});

/* Supprimer l'ancien brouillon contenant des données personnelles, sans en créer de nouveau. */
try{localStorage.removeItem(LEGACY_DRAFT)}catch(e){}

/* ---------- réception / collecte des données ---------- */
function collectData(){
  var d={
    'Nom':$('nom').value,'Prénom':$('prenom').value,'Date de naissance':fmtDate($('dn').value),
    'Lieu de naissance':$('ln').value,'Profession':$('prof').value,'Téléphone':$('tel').value,
    'Quartier / Village':$('quartier').value,"Personne à contacter en cas d'urgence":$('urg').value,
    'Montant de la cotisation':$('cot').value,"Signature de l'adhérent":$('sig').value,
    'Date et Signature du Bureau':$('bur').value,
    'Engagement':$('eng').checked?'Accepté':'Non accepté',
    'Date de la fiche':new Date().toLocaleString('fr-FR')
  };
  return d;
}
function toText(d){
  var sections=[
    {titre:'IDENTITÉ',champs:['Nom','Prénom','Date de naissance','Lieu de naissance']},
    {titre:'COORDONNÉES',champs:['Profession','Téléphone','Quartier / Village',"Personne à contacter en cas d'urgence"]},
    {titre:'ADHÉSION',champs:['Montant de la cotisation',"Signature de l'adhérent",'Date et Signature du Bureau','Engagement']},
    {titre:'ÉMISSION',champs:['Date de la fiche']}
  ];
  var lines=["FICHE D'ADHÉSION – Bitam Assistance Fraternelle (BAF)",''];
  sections.forEach(function(section){
    lines.push('['+section.titre+']');
    section.champs.forEach(function(k){lines.push(k+' : '+(d[k]||'—'))});
    lines.push('');
  });
  return lines.join('\n').trim();
}
function post(url,payload,json){
  var controller=new AbortController(),timer=setTimeout(function(){controller.abort()},15000);
  return fetch(url,{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload)})
    .finally(function(){clearTimeout(timer)})
    .then(function(r){return r.text().then(function(t){var j={};try{j=JSON.parse(t)}catch(e){}
      if(!r.ok||j.success===false||j.success==='false')throw new Error('HTTP '+r.status);return j})});
}
function send(subject,body,data){
  if(EMAILJS.serviceId&&EMAILJS.templateId&&EMAILJS.publicKey){
    var p={
      subject:subject,message:body,to_email:TO,
      nom:data.Nom,prenom:data['Prénom'],date_naissance:data['Date de naissance'],
      lieu_naissance:data['Lieu de naissance'],profession:data.Profession,
      telephone:data['Téléphone'],quartier:data['Quartier / Village'],
      urgence:data["Personne à contacter en cas d'urgence"],cotisation:data['Montant de la cotisation'],
      signature_adherent:data["Signature de l'adhérent"],bureau:data['Date et Signature du Bureau'],
      engagement:data.Engagement,date_fiche:data['Date de la fiche']
    };
    return post('https://api.emailjs.com/api/v1.0/email/send',{
      service_id:EMAILJS.serviceId,
      template_id:EMAILJS.templateId,
      user_id:EMAILJS.publicKey,
      template_params:p
    });
  }
  return Promise.reject(new Error('EmailJS non configuré'));
}
function retry(fn,n){return fn().catch(function(e){if(n<=0)throw e;return new Promise(function(r){setTimeout(r,1200)}).then(function(){return retry(fn,n-1)})})}
function emailJsError(error){
  var text=error&&error.message?error.message:String(error||'');
  if(text==='EmailJS non configuré'||text.indexOf('Configuration')===0)
    return 'Configuration EmailJS incomplète. Renseignez Public Key, Service ID et Template ID dans js/config.js.';
  if(text.indexOf('Abort')>=0||text.indexOf('timeout')>=0||text.indexOf('délai')>=0)
    return 'EmailJS n’a pas répondu à temps. Vérifiez votre connexion puis réessayez.';
  if(text.indexOf('Failed to fetch')>=0||text.indexOf('NetworkError')>=0)
    return 'Impossible de joindre EmailJS. Vérifiez votre connexion Internet.';
  if(text.indexOf('HTTP 400')>=0||text.indexOf('HTTP 401')>=0||text.indexOf('HTTP 403')>=0)
    return 'EmailJS a refusé la requête. Vérifiez les trois identifiants, les paramètres du modèle et les domaines autorisés.';
  if(text.indexOf('HTTP')>=0)
    return 'EmailJS a retourné une erreur ('+text.replace('Error ','')+'). Vérifiez le service et le modèle.';
  return 'L’envoi EmailJS a échoué. Vérifiez la configuration puis réessayez.';
}

/* ---------- affichage ---------- */
function showPopup(ok){
  var popup=$('sendPopup'),title=$('sendPopupTitle'),text=$('sendPopupText');
  popup.classList.toggle('success',ok);
  popup.classList.toggle('failure',!ok);
  if(mailtoResult==='sent'){
    title.textContent='Envoi confirmé';
    text.textContent='Vous avez indiqué avoir envoyé la fiche depuis votre application e-mail. La réception ne peut pas être vérifiée automatiquement.';
  }else if(mailtoResult==='not_sent'){
    title.textContent='Envoi non effectué';
    text.textContent='Vous avez indiqué ne pas avoir envoyé la fiche. Vous pouvez revenir à votre fiche ou copier le texte.';
  }else{
    title.textContent=ok?'Envoi réussi':'Envoi non confirmé';
    text.textContent=ok?
      'Votre fiche a été envoyée avec succès. Merci pour votre adhésion.' :
      (sendError||"L'envoi n'a pas abouti. Vous pourrez renvoyer la fiche par e-mail ou la copier.");
  }
  $('sendPopupClose').hidden=false;
  $('sendPopupSent').hidden=true;
  $('sendPopupNotSent').hidden=true;
  if(typeof popup.showModal==='function'){
    if(!popup.open)popup.showModal();
  }else{
    window.alert((ok?'Envoi réussi\n\n':'Envoi non confirmé\n\n')+text.textContent);
  }
}
function show(ok){
  showPopup(ok);
  form.hidden=true;$('done').hidden=false;$('ok').hidden=!ok;$('ko').hidden=ok;window.scrollTo(0,0);
}
function showDraftPopup(){
  var popup=$('sendPopup'),title=$('sendPopupTitle'),text=$('sendPopupText');
  popup.classList.remove('success','failure');
  title.textContent='Courriel prêt';
  text.textContent='Votre application e-mail doit ouvrir un brouillon adressé à '+TO+'. Dans votre messagerie, envoyez-le ou annulez-le, puis confirmez ici.';
  $('sendPopupClose').hidden=true;
  $('sendPopupSent').hidden=false;
  $('sendPopupNotSent').hidden=false;
  if(typeof popup.showModal==='function'){if(!popup.open)popup.showModal()}
  else window.alert(title.textContent+'\n\n'+text.textContent);
}
function resetBtn(){sendBtn.disabled=false;sendBtn.textContent='Envoyer'}

$('sendPopupClose').addEventListener('click',function(){$('sendPopup').close()});
$('sendPopupSent').addEventListener('click',function(){
  $('sendPopup').close();
  mailtoResult='sent';
  show(true);
});
$('sendPopupNotSent').addEventListener('click',function(){
  $('sendPopup').close();
  mailtoResult='not_sent';
  show(false);
});
$('sendPopup').addEventListener('cancel',function(e){e.preventDefault();this.close()});

/* ---------- envoi ---------- */
form.addEventListener('submit',function(e){
  e.preventDefault();
  if(isSending)return;
  if($('site_web')&&$('site_web').value)return;           // anti-spam : champ piège rempli par un robot
  var bad=ORDER.map(function(i){return check(i,true)}).filter(Boolean);
  if(bad.length){
    msg.textContent='Veuillez corriger '+bad.length+' champ'+(bad.length>1?'s':'')+' : '+bad.map(function(i){return FIELDS[i].label}).join(', ')+'.';
    var first=$(bad[0]);first.scrollIntoView({behavior:'smooth',block:'center'});try{first.focus({preventScroll:true})}catch(x){}
    return;
  }
  msg.textContent='';
  var data=collectData(),body=toText(data),subject="Fiche d'adhésion BAF – "+$('prenom').value+' '+$('nom').value;
  $('out').value='À : '+TO+'\nObjet : '+subject+'\n\n'+body;
  var hasEmailJS=EMAILJS.serviceId&&EMAILJS.templateId&&EMAILJS.publicKey;
  if(!hasEmailJS){
    sendError=emailJsError(new Error('EmailJS non configuré'));msg.textContent=sendError;
    show(false);
    return;
  }
  sendError='';
  isSending=true;
  sendBtn.disabled=true;sendBtn.textContent='Envoi en cours…';
  retry(function(){return send(subject,body,data)},0)
    .then(function(){isSending=false;resetBtn();show(true)})
    .catch(function(error){isSending=false;resetBtn();sendError=emailJsError(error);msg.textContent=sendError;show(false)});
});

/* ---------- boutons ---------- */
$('cancel').addEventListener('click',function(){
  form.reset();
  ORDER.forEach(function(i){var b=errBox(i);b.textContent='';$(i).classList.remove('invalid');$(i).setAttribute('aria-invalid','false')});
  msg.textContent='Formulaire effacé.';setTimeout(function(){msg.textContent=''},2500);
});
$('mail').addEventListener('click',function(){
  var b=$('out').value.split('\n\n').slice(1).join('\n\n');
  window.location.href='mailto:'+TO+'?subject='+encodeURIComponent("Fiche d'adhésion BAF")+'&body='+encodeURIComponent(b);
});
$('copy').addEventListener('click',function(){var x=$('out');x.select();try{navigator.clipboard.writeText(x.value).catch(function(){document.execCommand('copy')})}catch(e){try{document.execCommand('copy')}catch(y){}}
  $('copy').textContent='Copié ✓';setTimeout(function(){$('copy').textContent='Copier le texte'},2000)});
$('back').addEventListener('click',function(){$('done').hidden=true;form.hidden=false});
$('again').addEventListener('click',function(){form.reset();$('done').hidden=true;form.hidden=false});
})();
