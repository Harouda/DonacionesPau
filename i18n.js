'use strict';

// Textos del quiosco. Pocos y cortos: la pantalla se entiende sin leer.
// Notas de lengua, para no estropearlos al editar:
//  - ca: nunca «Dona a la mesquita»: «dona» también es «mujer». Los botones van en imperativo, no en infinitivo.
//  - ar: «تبرّع للمسجد» se lee como «dona» y como «donativo», así que vale para hombres y mujeres.
//    En las instrucciones, «يُرجى» + nombre verbal, que no marca género.
//  - ar: «تبرّع» es dar sin obligación; no sirve para el zakat, que es obligatorio.
const LANG_NAMES = { es: 'Español', ca: 'Català', fr: 'Français', en: 'English', ar: 'العربية' };
const LANG_CODES = { es: 'ES', ca: 'CA', fr: 'FR', en: 'EN', ar: 'ع' };

const TEXTS = {
  es: {
    title: 'Dona a la mezquita',
    other: 'Otra cantidad', cause: '¿Para qué es tu donación?',
    donate: 'Donar', max: 'El máximo es {n} €',
    tap: 'Acerca tu tarjeta al lector', cancel: 'Cancelar',
    pin: 'Introduce el PIN en el lector', processing: 'Procesando el pago…', checking: 'Comprobando el pago…',
    thanks: 'Gracias', erase: 'Borrar', back: 'Volver',
    readerOff: 'El lector no funciona ahora mismo. Avisa a alguien de la mezquita.',
    e_network: 'No hay conexión. Inténtalo de nuevo.',
    e_reader_offline: 'El lector está apagado o sin conexión.',
    e_reader_busy: 'El lector está ocupado. Inténtalo en unos segundos.',
    e_start: 'No se ha podido iniciar el pago. Inténtalo de nuevo.',
    failed: 'El pago no se ha completado. No se te ha cobrado nada.',
    timeout: 'Se ha agotado el tiempo. Inténtalo de nuevo.',
    unconfirmed: 'No hemos podido confirmar el pago. Si el lector mostró «aprobado», tu donación ha llegado.'
  },
  ca: {
    title: 'Fes un donatiu a la mesquita',
    other: 'Una altra quantitat', cause: 'Per a què és el teu donatiu?',
    donate: 'Fes el donatiu', max: 'El màxim és {n} €',
    tap: 'Apropa la targeta al lector', cancel: 'Cancel·la',
    pin: 'Introdueix el PIN al lector', processing: 'Processant el pagament…', checking: 'Comprovant el pagament…',
    thanks: 'Gràcies', erase: 'Esborra', back: 'Torna',
    readerOff: 'El lector no funciona ara mateix. Avisa algú de la mesquita.',
    e_network: 'No hi ha connexió. Torna-ho a provar.',
    e_reader_offline: 'El lector està apagat o sense connexió.',
    e_reader_busy: 'El lector està ocupat. Torna-ho a provar d’aquí a uns segons.',
    e_start: 'No s’ha pogut iniciar el pagament. Torna-ho a provar.',
    failed: 'El pagament no s’ha completat. No se t’ha cobrat res.',
    timeout: 'S’ha esgotat el temps. Torna-ho a provar.',
    unconfirmed: 'No hem pogut confirmar el pagament. Si el lector ha mostrat «aprovat», el teu donatiu ha arribat.'
  },
  fr: {
    title: 'Faites un don à la mosquée',
    other: 'Autre montant', cause: 'À quoi est destiné votre don ?',
    donate: 'Donner', max: 'Le maximum est de {n} €',
    tap: 'Approchez votre carte du lecteur', cancel: 'Annuler',
    pin: 'Composez votre code sur le lecteur', processing: 'Paiement en cours…', checking: 'Vérification du paiement…',
    thanks: 'Merci', erase: 'Effacer', back: 'Retour',
    readerOff: 'Le lecteur ne fonctionne pas pour le moment. Prévenez quelqu’un de la mosquée.',
    e_network: 'Pas de connexion. Réessayez.',
    e_reader_offline: 'Le lecteur est éteint ou hors ligne.',
    e_reader_busy: 'Le lecteur est occupé. Réessayez dans quelques secondes.',
    e_start: 'Le paiement n’a pas pu démarrer. Réessayez.',
    failed: 'Le paiement n’a pas abouti. Vous n’avez pas été débité.',
    timeout: 'Le délai est écoulé. Réessayez.',
    unconfirmed: 'Nous n’avons pas pu confirmer le paiement. Si le lecteur a affiché « accepté », votre don est bien arrivé.'
  },
  en: {
    title: 'Donate to the mosque',
    other: 'Other amount', cause: 'What is your donation for?',
    donate: 'Donate', max: 'The maximum is €{n}',
    tap: 'Tap your card on the reader', cancel: 'Cancel',
    pin: 'Enter your PIN on the reader', processing: 'Processing payment…', checking: 'Checking the payment…',
    thanks: 'Thank you', erase: 'Delete', back: 'Back',
    readerOff: 'The reader isn’t working right now. Please tell someone at the mosque.',
    e_network: 'No connection. Please try again.',
    e_reader_offline: 'The reader is off or not connected.',
    e_reader_busy: 'The reader is busy. Try again in a few seconds.',
    e_start: 'The payment could not be started. Please try again.',
    failed: 'The payment didn’t go through. You have not been charged.',
    timeout: 'Time ran out. Please try again.',
    unconfirmed: 'We could not confirm the payment. If the reader showed “approved”, your donation has arrived.'
  },
  ar: {
    title: 'تبرّع للمسجد',
    other: 'مبلغ آخر', cause: 'وجه التبرّع',
    donate: 'تبرّع', max: 'الحد الأقصى {n} €',
    tap: 'يُرجى تقريب البطاقة من القارئ', cancel: 'إلغاء',
    pin: 'يُرجى إدخال الرمز السري على القارئ', processing: 'جارٍ معالجة الدفع…', checking: 'جارٍ التحقق من الدفع…',
    thanks: 'جزاكم الله خيرًا', erase: 'حذف', back: 'رجوع',
    readerOff: 'القارئ لا يعمل حاليًا. يُرجى إبلاغ إدارة المسجد.',
    e_network: 'لا يوجد اتصال. يُرجى المحاولة مجددًا.',
    e_reader_offline: 'القارئ مطفأ أو غير متصل.',
    e_reader_busy: 'القارئ مشغول. يُرجى المحاولة بعد بضع ثوانٍ.',
    e_start: 'تعذّر بدء الدفع. يُرجى المحاولة مجددًا.',
    failed: 'لم تكتمل عملية الدفع، ولم يُخصم أي مبلغ.',
    timeout: 'انتهت المهلة. يُرجى المحاولة مجددًا.',
    unconfirmed: 'تعذّر تأكيد الدفع. إذا ظهرت على القارئ عبارة «مقبول» فقد وصل التبرّع.'
  }
};
