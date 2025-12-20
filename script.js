// Minimal interaction: select amount, custom amount, open modal to confirm
const amtButtons = document.querySelectorAll('.amt');
const customInput = document.getElementById('custom-amount');
const donateBtn = document.getElementById('donate-btn');
let selectedAmount = null;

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

const modal = document.getElementById('modal');
const modalBody = document.getElementById('modal-body');
const confirm = document.getElementById('confirm');
const cancel = document.getElementById('cancel');

function openModal(amount){
  modalBody.innerHTML = `<strong>Vas a donar ${amount} €</strong><br><em>ستتبرع بمبلغ ${amount} يورو</em>`;
  modal.setAttribute('aria-hidden','false');
}
function closeModal(){
  modal.setAttribute('aria-hidden','true');
}

donateBtn.addEventListener('click', ()=>{
  if(!selectedAmount){
    alert('Por favor selecciona o escribe una cantidad válida.');
    return;
  }
  openModal(selectedAmount);
});

confirm.addEventListener('click', ()=>{
  closeModal();
  // Aquí se integraría la pasarela de pago
  alert(`¡Gracias! Donación de ${selectedAmount} € registrada (simulado).`);
});
cancel.addEventListener('click', closeModal);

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
  // Try to call the local payments server to create a Stripe Checkout session.
  return fetch('/create-checkout-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount })
  }).then(r=>{
    if(!r.ok) throw new Error('No payment server');
    return r.json();
  }).then(data=>{
    if(data && data.url){
      // Redirect user to Stripe Checkout
      window.location = data.url;
      return {status:'redirect', url: data.url};
    }
    return {status:'error'};
  }).catch(err=>{
    console.warn('Payment server not available, falling back to simulated flow.', err);
    return Promise.resolve({status:'simulated', amount});
  });
}

confirm.addEventListener('click', ()=>{
  closeModal();
  startPayment(selectedAmount).then(resp=>{
    if(resp && resp.status === 'simulated'){
      // Mostrar aleyah de agradecimiento y animación
      document.getElementById('post-ayah').style.display = 'block';
      document.getElementById('post-ayah').setAttribute('aria-hidden','false');
      // Pequeña celebración: confetti
      runConfetti();
      // Mensaje breve
      setTimeout(()=>{
        alert(`¡Gracias! Donación de ${selectedAmount} € registrada. Que Al-lah te recompense.`);
      }, 600);
    } else {
      alert('Donación procesada. Gracias.');
    }
  }).catch(err=>{
    alert('Error al iniciar el pago (ver consola).');
    console.error(err);
  });
});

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