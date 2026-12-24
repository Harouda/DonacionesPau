'use strict';

// Textos del quiosco. Pocos y cortos: la pantalla se entiende sin leer.
const LANG_NAMES = { es: 'Español', ca: 'Català', fr: 'Français', en: 'English', ar: 'العربية' };
const LANG_CODES = { es: 'ES', ca: 'CA', fr: 'FR', en: 'EN', ar: 'ع' };

const TEXTS = {
  es: {
    title: 'Dona a tu mezquita',
    other: 'Otra cantidad', cause: '¿Para qué es tu donación?',
    donate: 'Donar', max: 'El máximo es {n} €',
    tap: 'Acerca tu tarjeta al lector', cancel: 'Cancelar',
    pin: 'Introduce el PIN en el lector', processing: 'Procesando el pago…', checking: 'Comprobando el pago…',
    thanks: 'Gracias', erase: 'Borrar', back: 'Volver',
    readerOff: 'El lector de tarjetas no está disponible ahora mismo. Avisa a un responsable.',
    e_network: 'No hay conexión con el servidor de pagos. Inténtalo de nuevo.',
    e_reader_offline: 'El lector está apagado o sin conexión.',
    e_reader_busy: 'El lector está ocupado. Inténtalo en unos segundos.',
    e_start: 'No se ha podido iniciar el cobro en el lector.',
    failed: 'El pago no se ha completado. No se ha cobrado nada.',
    timeout: 'Se ha agotado el tiempo de espera. Puedes volver a intentarlo.',
    unconfirmed: 'No hemos podido confirmar el pago. Si el lector mostró «aprobado», tu donación se ha recibido.'
  },
  ca: {
    title: 'Dona a la teva mesquita',
    other: 'Una altra quantitat', cause: 'Per a què és el teu donatiu?',
    donate: 'Donar', max: 'El màxim és {n} €',
    tap: 'Acosta la targeta al lector', cancel: 'Cancel·la',
    pin: 'Introdueix el PIN al lector', processing: 'Processant el pagament…', checking: 'Comprovant el pagament…',
    thanks: 'Gràcies', erase: 'Esborra', back: 'Torna',
    readerOff: 'El lector de targetes no està disponible ara mateix. Avisa un responsable.',
    e_network: 'No hi ha connexió amb el servidor de pagaments. Torna-ho a provar.',
    e_reader_offline: 'El lector està apagat o sense connexió.',
    e_reader_busy: 'El lector està ocupat. Torna-ho a provar d’aquí a uns segons.',
    e_start: 'No s’ha pogut iniciar el cobrament al lector.',
    failed: 'El pagament no s’ha completat. No s’ha cobrat res.',
    timeout: 'S’ha esgotat el temps d’espera. Pots tornar-ho a provar.',
    unconfirmed: 'No hem pogut confirmar el pagament. Si el lector ha mostrat «aprovat», hem rebut el teu donatiu.'
  },
  fr: {
    title: 'Donnez à votre mosquée',
    other: 'Autre montant', cause: 'À quoi est destiné votre don ?',
    donate: 'Donner', max: 'Le maximum est de {n} €',
    tap: 'Approchez votre carte du lecteur', cancel: 'Annuler',
    pin: 'Saisissez le code sur le lecteur', processing: 'Paiement en cours…', checking: 'Vérification du paiement…',
    thanks: 'Merci', erase: 'Effacer', back: 'Retour',
    readerOff: 'Le lecteur de cartes n’est pas disponible. Prévenez un responsable.',
    e_network: 'Pas de connexion au serveur de paiement. Réessayez.',
    e_reader_offline: 'Le lecteur est éteint ou hors ligne.',
    e_reader_busy: 'Le lecteur est occupé. Réessayez dans quelques secondes.',
    e_start: 'Impossible de lancer le paiement sur le lecteur.',
    failed: 'Le paiement n’a pas abouti. Rien n’a été débité.',
    timeout: 'Le délai est écoulé. Vous pouvez réessayer.',
    unconfirmed: 'Nous n’avons pas pu confirmer le paiement. Si le lecteur a affiché « approuvé », votre don a bien été reçu.'
  },
  en: {
    title: 'Give to your mosque',
    other: 'Other amount', cause: 'What is your donation for?',
    donate: 'Donate', max: 'The maximum is €{n}',
    tap: 'Hold your card to the reader', cancel: 'Cancel',
    pin: 'Enter your PIN on the reader', processing: 'Processing payment…', checking: 'Checking the payment…',
    thanks: 'Thank you', erase: 'Delete', back: 'Back',
    readerOff: 'The card reader is not available right now. Please tell a member of staff.',
    e_network: 'No connection to the payment server. Please try again.',
    e_reader_offline: 'The reader is off or not connected.',
    e_reader_busy: 'The reader is busy. Try again in a few seconds.',
    e_start: 'The payment could not be started on the reader.',
    failed: 'The payment was not completed. You have not been charged.',
    timeout: 'The time ran out. You can try again.',
    unconfirmed: 'We could not confirm the payment. If the reader showed “approved”, we have received your donation.'
  },
  ar: {
    title: 'تبرّع لمسجدك',
    other: 'مبلغ آخر', cause: 'لماذا تتبرّع؟',
    donate: 'تبرّع', max: 'الحد الأقصى {n} €',
    tap: 'قرّب بطاقتك من القارئ', cancel: 'إلغاء',
    pin: 'أدخل الرمز السري على القارئ', processing: 'جارٍ معالجة الدفع…', checking: 'جارٍ التحقق من الدفع…',
    thanks: 'جزاكم الله خيرًا', erase: 'حذف', back: 'رجوع',
    readerOff: 'قارئ البطاقات غير متاح الآن. يُرجى إبلاغ أحد المسؤولين.',
    e_network: 'لا يوجد اتصال بخادم الدفع. حاول مرة أخرى.',
    e_reader_offline: 'القارئ مطفأ أو غير متصل.',
    e_reader_busy: 'القارئ مشغول. حاول بعد بضع ثوانٍ.',
    e_start: 'تعذّر بدء الدفع على القارئ.',
    failed: 'لم تكتمل عملية الدفع، ولم يُخصم أي مبلغ.',
    timeout: 'انتهت المهلة. يمكنك المحاولة مرة أخرى.',
    unconfirmed: 'لم نتمكن من تأكيد الدفع. إذا ظهرت على القارئ عبارة «مقبول» فقد وصل تبرّعك.'
  }
};
