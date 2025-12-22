// Minimal interaction: select amount, custom amount, open modal to confirm
const amtButtons = document.querySelectorAll('.amt');
const customInput = document.getElementById('custom-amount');
const donateBtn = document.getElementById('donate-btn');
const nfcModal = document.getElementById('nfc-modal');
const nfcCancel = document.getElementById('nfc-cancel');
let selectedAmount = null;
let fitTimeout = null;
// KIOSK_MODE: when true the page will be forced to fit the card to the viewport
// and scrolling will be disabled. Use UI toggle to change at runtime.
let KIOSK_MODE = true;

// Kiosk toggle UI wiring (button added in HTML)
function setKioskMode(enabled){
  KIOSK_MODE = !!enabled;
  const btn = document.getElementById('kiosk-toggle');
  try{ if(KIOSK_MODE) document.body.classList.add('kiosk'); else document.body.classList.remove('kiosk'); }catch(e){}
  if(btn) btn.setAttribute('aria-pressed', KIOSK_MODE? 'true' : 'false');
  try{ localStorage.setItem('kiosk', KIOSK_MODE? '1' : '0'); }catch(e){}
  scheduleFit();
}

// Initialize kiosk state from storage if available
try{ const stored = localStorage.getItem('kiosk'); if(stored !== null) KIOSK_MODE = stored === '1'; }catch(e){}

window.addEventListener('load', ()=>{
  const btn = document.getElementById('kiosk-toggle');
  if(btn){
    btn.addEventListener('click', ()=>{ setKioskMode(!KIOSK_MODE); });
    btn.setAttribute('aria-pressed', KIOSK_MODE? 'true' : 'false');
  }
  // apply initial state
  setKioskMode(KIOSK_MODE);
});

// Set CSS --vh variable to handle mobile browser UI chrome (Safari dynamic bars)
function setVh(){
  const vh = window.innerHeight * 0.01;
  document.documentElement.style.setProperty('--vh', `${vh}px`);
}

// update --vh on load/resize/orientation changes
window.addEventListener('load', setVh);
window.addEventListener('resize', setVh);
window.addEventListener('orientationchange', ()=>{ setVh(); scheduleFit(); });

// Register service worker for PWA / Add-to-Home-Screen behavior
if('serviceWorker' in navigator){
  window.addEventListener('load', ()=>{
    navigator.serviceWorker.register('/sw.js').catch(err=>{ console.warn('SW registration failed', err); });
  });
}

// NOTE: card styling is kept light/cream for maximum legibility on dark background.

amtButtons.forEach(b=>{
  b.addEventListener('click', ()=>{
    amtButtons.forEach(x=>{ x.classList.remove('active'); x.setAttribute('aria-checked','false'); });
    b.classList.add('active');
    b.setAttribute('aria-checked','true');
    selectedAmount = Number(b.dataset.amount);
    customInput.value = '';
  })
});

customInput.addEventListener('input', ()=>{
  amtButtons.forEach(x=>{ x.classList.remove('active'); x.setAttribute('aria-checked','false'); });
  const v = Number(customInput.value);
  selectedAmount = v>0? v: null;
});

// Confirmation page inside the card (page-like, not an overlay)
const card = document.querySelector('.card');
const confirmationPage = document.getElementById('confirmation-page');
const confirmMsg = document.getElementById('confirm-msg');
const confirmPostAyah = document.getElementById('confirm-post-ar');
const anotherBtn = document.getElementById('another-btn');
let confirmAutoReturnTimeout = null;

function showConfirmation(amount){
  if(card) card.classList.add('show-confirmation');
  if(confirmationPage){ confirmationPage.style.display = 'flex'; confirmationPage.setAttribute('aria-hidden','false'); }
  // Arabic: "You have donated X euros" — show Arabic with Amiri font in its own block
  if(confirmMsg) confirmMsg.innerHTML = `<strong>Has donado ${amount} €</strong><span class="confirm-msg-ar"><em>لقد تبرعت بمبلغ ${amount} يورو</em></span>`;
  if(confirmPostAyah) confirmPostAyah.parentElement.setAttribute('aria-hidden','false');
  // Celebration + refit
  runConfetti();
  setTimeout(()=>{ scheduleFit(); }, 90);
  // Auto-return to initial page after 10 seconds
  if(confirmAutoReturnTimeout) clearTimeout(confirmAutoReturnTimeout);
  confirmAutoReturnTimeout = setTimeout(()=>{
    hideConfirmation();
  }, 10000);
}

function hideConfirmation(){
  if(confirmAutoReturnTimeout) { clearTimeout(confirmAutoReturnTimeout); confirmAutoReturnTimeout = null; }
  if(card) card.classList.remove('show-confirmation');
  if(confirmationPage){ confirmationPage.style.display = 'none'; confirmationPage.setAttribute('aria-hidden','true'); }
  const post = document.getElementById('post-ayah');
  if(post){ post.style.display = 'none'; post.setAttribute('aria-hidden','true'); }
  // Reset selection
  selectedAmount = null;
  amtButtons.forEach(x=>{ x.classList.remove('active'); x.setAttribute('aria-checked','false'); });
  customInput.value = '';
  setTimeout(()=>{ scheduleFit(); }, 80);
}

donateBtn.addEventListener('click', ()=>{
  if(!selectedAmount){
    alert('Por favor selecciona o escribe una cantidad válida.');
    return;
  }
  startPayment(selectedAmount).then(resp=>{
    if(resp && resp.status === 'simulated'){
      showConfirmation(selectedAmount);
    } else if(resp && resp.status === 'redirect'){
      // real redirect handled by payment provider
    } else {
      showConfirmation(selectedAmount);
    }
  }).catch(err=>{ console.error(err); showConfirmation(selectedAmount); });
});

if(anotherBtn) anotherBtn.addEventListener('click', hideConfirmation);

// Aleyas sugeridas (árabe + traducción corta). Se renderizan como tarjetas.
const ayahListEl = document.getElementById('ayah-list');
const ayahAr = document.getElementById('ayah-ar');

const ayahs = [
  {id:'a1', ref:'Sura 2:261', ar: 'مَثَلُ الَّذِينَ يُنفِقُونَ أَمْوَالَهُمْ فِي سَبِيلِ اللَّهِ كَمَثَلِ حَبَّةٍ أَنبَتَتْ سَبْعَ سَنَابِلَ...', es: 'El ejemplo de quienes gastan sus bienes en el camino de Al-lah: como una semilla que produce siete espigas...'},
  {id:'a2', ref:'Sura 2:274', ar: 'الَّذِينَ يُنفِقُونَ أَمْوَالَهُمْ بِاللَّيْلِ وَالنَّهَارِ سِرًّا وَعَلَانِيَةً فَلَهُمْ أَجْرُهُمْ عِنْدَ رَبِّهِمْ', es: 'Los que gastan sus bienes noche y día, en secreto y en público: tendrán su recompensa junto a su Señor.'},
  {id:'a3', ref:'Sura 3:92', ar: 'لَن تَنَالُوا الْبِرَّ حَتَّىٰ تُنفِقُوا مِمَّا تُحِبُّونَ', es: 'No alcanzaréis la piedad hasta que no gastéis de lo que amáis.'},
  {id:'a4', ref:'Sura 9:60', ar: 'إِنَّمَا الصَّدَقَاتُ لِلْفُقَرَاءِ وَالْمَسَاكِينِ...', es: 'Las limosnas son para los pobres, los necesitados...'},
  {id:'a5', ref:'Sura 57:18', ar: 'إِنَّمَا يُوفَّى الصَّادِقُونَ أَجْرَهُم بِغَيْرِ حِسَابٍ', es: 'A los caritativos se les recompensará sin medida.'}
];

function renderAyahs(){
  ayahListEl.innerHTML = '';
  ayahs.forEach(a=>{
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'ayah-card';
    card.setAttribute('data-id', a.id);
    card.innerHTML = `<div class="card-ar" style="font-family:Amiri;direction:rtl;text-align:right">${a.ar}</div><div class="ayah-ref">${a.ref}</div>`;
      card.addEventListener('click', ()=>{
        document.querySelectorAll('.ayah-card').forEach(x=>x.classList.remove('active'));
        card.classList.add('active');
        // Mostrar solo la aleyah en árabe (sin traducción)
        ayahAr.textContent = a.ar;
        document.querySelector('.ayah-block').classList.add('rtl');
      });
    ayahListEl.appendChild(card);
  });
}

renderAyahs();

// Payment placeholder: function to call backend/payment gateway (pendiente)
function startPayment(amount){
  // Show simulated contactless reader modal while attempting real server call.
  showNfcModal();
  // In hosted environments (e.g. vercel.app) where no backend exists, force simulated flow.
  const isLocal = ['localhost','127.0.0.1','::1'].includes(window.location.hostname);
  if(!isLocal){
    return simulateNfcSuccess(amount);
  }
  // Attempt to call backend; if backend not available we will simulate success after a timeout.
  return fetch('/create-checkout-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount })
  }).then(r=>{
    if(!r.ok) throw new Error('No payment server');
    return r.json();
  }).then(data=>{
    // If server provides a redirect url (real Checkout), navigate there.
    if(data && data.url){
      hideNfcModal();
      window.location = data.url;
      return {status:'redirect', url: data.url};
    }
    // If server indicates simulated mode, simulate tap success.
    if(data && data.simulated){
      return simulateNfcSuccess(amount);
    }
    hideNfcModal();
    return {status:'error'};
  }).catch(err=>{
    console.warn('Payment server not available, falling back to simulated flow.', err);
    // If server not reachable, keep modal visible and simulate success after a short delay
    return simulateNfcSuccess(amount);
  });
}

// NFC modal helpers (simulated)
function showNfcModal(){
  if(nfcModal){ nfcModal.style.display = 'flex'; nfcModal.setAttribute('aria-hidden','false'); }
}
function hideNfcModal(){
  if(nfcModal){ nfcModal.style.display = 'none'; nfcModal.setAttribute('aria-hidden','true'); }
}

function simulateNfcSuccess(amount){
  return new Promise((resolve)=>{
    // simulate a short delay for user to 'tap' card
    setTimeout(()=>{
      hideNfcModal();
      // optionally call a local webhook or endpoint to mark payment; here we just resolve
      resolve({status:'simulated', amount});
    }, 2000 + Math.random()*1600);
  });
}

if(nfcCancel){ nfcCancel.addEventListener('click', ()=>{ hideNfcModal(); }); }

// Simple confetti effect (DOM-based)
function runConfetti(){
  const colors = ['#d4af37','#1e6b86','#f28c38','#8bd3c7','#6b7b82'];
  const count = 28;
  const pieces = [];
  for(let i=0;i<count;i++){
    const el = document.createElement('div');
    el.className = 'confetti-piece';
    const color = colors[Math.floor(Math.random()*colors.length)];
    el.style.background = color;
    el.style.left = (50 + (Math.random()*80-40)) + '%';
    el.style.top = '-10%';
    el.style.transform = `rotate(${Math.random()*360}deg)`;
    document.body.appendChild(el);
    pieces.push(el);
    // animate
    const dx = (Math.random()*200-100);
    const duration = 2200 + Math.random()*1000;
    el.animate([
      {transform: el.style.transform + ' translateY(0) translateX(0)', opacity:1},
      {transform: `rotate(${Math.random()*720}deg) translateY(${window.innerHeight + 200}px) translateX(${dx}px)`, opacity:0.85}
    ],{duration, easing:'cubic-bezier(.2,.8,.2,1)'});
    // cleanup
    setTimeout(()=>{ try{el.remove()}catch(e){} }, duration+200);
  }
}

// Fit-card logic: scale the .card so it fully fits inside the viewport without scrolling.
function fitCardToViewport(){
  const card = document.querySelector('.card');
  if(!card) return;
  // Reset any previous transform
  card.style.transform = '';
  // Use top origin to avoid vertical clipping on some browsers/devices
  card.style.transformOrigin = 'top center';

  // Use the element's full rendered size (including padding)
  const rect = card.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  // If kiosk mode is active, make the card full-bleed via CSS and skip JS scaling.
  if(typeof KIOSK_MODE !== 'undefined' && KIOSK_MODE){
    try{ document.body.classList.add('kiosk'); }catch(e){}
    card.style.transform = '';
    return;
  }

  // Compute scale factor that fits both width and height.
  // If the card already fits, scale = 1.
  let scale = 1;
  if(!(rect.width <= vw - 8 && rect.height <= vh - 8)){
    const scaleW = (vw - 16) / rect.width;
    const scaleH = (vh - 16) / rect.height;
    scale = Math.min(scaleW, scaleH, 1);
  }
  // Center the scaled card vertically where possible to avoid top/bottom clipping.
  const translateY = Math.max(0, Math.round((vh - rect.height * scale) / 2));
  card.style.transform = `translate3d(0,${translateY}px,0) scale(${scale})`;
  if(KIOSK_MODE){
    try{ document.body.classList.add('kiosk'); }catch(e){}
    card.style.overflow = 'hidden';
  } else {
    try{ document.body.classList.remove('kiosk'); }catch(e){}
    card.style.overflow = '';
  }
}
// Run on load, resize and orientation change. Debounce to avoid thrashing.
function scheduleFit(){
  if(fitTimeout) clearTimeout(fitTimeout);
  fitTimeout = setTimeout(()=>{ fitCardToViewport(); fitTimeout = null; }, 80);
}

window.addEventListener('load', scheduleFit);
window.addEventListener('resize', scheduleFit);
window.addEventListener('orientationchange', scheduleFit);
