'use strict';

// Textos del quiosco. El árabe se ve siempre en pantalla; el visitante elige el otro idioma.
const LANG_NAMES = { es: 'Español', ca: 'Català', fr: 'Français', en: 'English' };

const TEXTS = {
  es: {
    title: 'Dona a la mezquita', how: 'Toca una cantidad y acerca tu tarjeta al lector',
    other: 'Otra cantidad', cause: '¿Para qué es tu donación?', methods: 'Pago con tarjeta, móvil o reloj',
    donate: 'Donar', max: 'El máximo es {n} €', donation: 'Donación',
    tap: 'Acerca tu tarjeta o móvil al lector', cancel: 'Cancelar',
    connecting: 'Conectando con el lector…', waiting: 'Esperando la tarjeta…',
    pin: 'Introduce el PIN en el lector', processing: 'Procesando el pago…', checking: 'Comprobando el pago…',
    thanks: '¡Gracias!', donated: 'Has donado', back: 'Volver', quran: 'Corán',
    r_online: 'Lector listo', r_offline: 'Lector sin conexión', r_demo: 'Modo demo', r_checking: 'Comprobando…',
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
    title: 'Fes un donatiu a la mesquita', how: 'Toca una quantitat i acosta la targeta al lector',
    other: 'Una altra quantitat', cause: 'Per a què és el teu donatiu?', methods: 'Pagament amb targeta, mòbil o rellotge',
    donate: 'Donar', max: 'El màxim és {n} €', donation: 'Donatiu',
    tap: 'Acosta la targeta o el mòbil al lector', cancel: 'Cancel·la',
    connecting: 'Connectant amb el lector…', waiting: 'Esperant la targeta…',
    pin: 'Introdueix el PIN al lector', processing: 'Processant el pagament…', checking: 'Comprovant el pagament…',
    thanks: 'Gràcies!', donated: 'Has donat', back: 'Torna', quran: 'Alcorà',
    r_online: 'Lector a punt', r_offline: 'Lector sense connexió', r_demo: 'Mode demo', r_checking: 'Comprovant…',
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
    title: 'Faites un don à la mosquée', how: 'Touchez un montant et approchez votre carte du lecteur',
    other: 'Autre montant', cause: 'À quoi est destiné votre don ?', methods: 'Paiement par carte, téléphone ou montre',
    donate: 'Donner', max: 'Le maximum est de {n} €', donation: 'Don',
    tap: 'Approchez votre carte ou téléphone du lecteur', cancel: 'Annuler',
    connecting: 'Connexion au lecteur…', waiting: 'En attente de la carte…',
    pin: 'Saisissez le code sur le lecteur', processing: 'Paiement en cours…', checking: 'Vérification du paiement…',
    thanks: 'Merci !', donated: 'Vous avez donné', back: 'Retour', quran: 'Coran',
    r_online: 'Lecteur prêt', r_offline: 'Lecteur hors ligne', r_demo: 'Mode démo', r_checking: 'Vérification…',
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
    title: 'Donate to the mosque', how: 'Tap an amount, then hold your card to the reader',
    other: 'Other amount', cause: 'What is your donation for?', methods: 'Pay by card, phone or watch',
    donate: 'Donate', max: 'The maximum is €{n}', donation: 'Donation',
    tap: 'Hold your card or phone to the reader', cancel: 'Cancel',
    connecting: 'Connecting to the reader…', waiting: 'Waiting for your card…',
    pin: 'Enter your PIN on the reader', processing: 'Processing payment…', checking: 'Checking the payment…',
    thanks: 'Thank you!', donated: 'You donated', back: 'Back', quran: 'Quran',
    r_online: 'Reader ready', r_offline: 'Reader offline', r_demo: 'Demo mode', r_checking: 'Checking…',
    readerOff: 'The card reader is not available right now. Please tell a member of staff.',
    e_network: 'No connection to the payment server. Please try again.',
    e_reader_offline: 'The reader is off or not connected.',
    e_reader_busy: 'The reader is busy. Try again in a few seconds.',
    e_start: 'The payment could not be started on the reader.',
    failed: 'The payment was not completed. You have not been charged.',
    timeout: 'The time ran out. You can try again.',
    unconfirmed: 'We could not confirm the payment. If the reader showed “approved”, we have received your donation.'
  }
};
