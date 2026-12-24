/* Contatos de ajuda por país e fontes. Cada contato foi conferido na página oficial indicada (dez/2026).
   Só entra país cujo contato alguém abriu e leu na fonte. */
const PAISES = {
  BR: { nome: { pt: 'Brasil', en: 'Brazil', es: 'Brasil' }, idioma: 'pt', emerg: ['192', 'SAMU'], itens: [
    { t: 'CVV', n: '188', url: 'https://cvv.org.br/o-cvv/', d: { pt: 'Apoio emocional. Ligação gratuita, 24 horas, com sigilo. Também tem chat no site.', en: 'Emotional support in Portuguese. Free call, 24 hours, confidential. Chat on the website too.', es: 'Apoyo emocional en portugués. Llamada gratuita, 24 horas, confidencial. También hay chat en el sitio.' } },
    { t: 'UBS', url: 'https://linhasdecuidado.saude.gov.br/portal/depressao/sou-paciente-familiar/', d: { pt: 'O posto de saúde do seu bairro. É o primeiro lugar pra procurar no SUS.', en: 'Your local public health centre, the first place to go in the public system.', es: 'El centro de salud del barrio, el primer lugar al que acudir en el sistema público.' } },
    { t: 'CAPS', url: 'https://agenciagov.ebc.com.br/noticias/202509/saude-mental-no-sus-saiba-como-buscar-atendimento', d: { pt: 'Centro de saúde mental do SUS. Trabalha de portas abertas: dá pra ir sem encaminhamento.', en: 'Public mental health centre. Open door: you can go without a referral.', es: 'Centro público de salud mental. De puertas abiertas: se puede ir sin derivación.' } } ] },
  US: { nome: { pt: 'Estados Unidos', en: 'United States', es: 'Estados Unidos' }, idioma: 'en', emerg: ['911', ''], itens: [
    { t: '988 Lifeline', n: '988', url: 'https://988lifeline.org/faq/', d: { pt: 'Pra quem está passando por um momento difícil. Ligue ou mande mensagem. Em espanhol, tecle 2.', en: 'For anyone who is struggling. Call or text. For Spanish, press 2.', es: 'Para quien lo está pasando mal. Llama o envía un mensaje. En español, marca 2.' } } ] },
  GB: { nome: { pt: 'Reino Unido', en: 'United Kingdom', es: 'Reino Unido' }, idioma: 'en', emerg: ['999', ''], itens: [
    { t: 'Samaritans', n: '116 123', url: 'https://www.samaritans.org/how-we-can-help/contact-samaritan/', d: { pt: 'Conversa gratuita, dia e noite, todos os dias.', en: 'Free to call, day or night, every day.', es: 'Llamada gratuita, de día y de noche, todos los días.' } },
    { t: 'NHS', n: '111', url: 'https://londonwaitingroom.nhs.uk/urgent-help', d: { pt: 'Pra crise de saúde mental, escolha a opção 2.', en: 'For a mental health crisis, choose option 2.', es: 'Para una crisis de salud mental, elige la opción 2.' } },
    { t: 'NHS talking therapies', url: 'https://www.nhs.uk/mental-health/conditions/generalised-anxiety-disorder-gad/', d: { pt: 'Terapia pelo sistema público pra maiores de 18. Dá pra se inscrever direto.', en: 'Therapy on the NHS if you’re 18 or over. You can refer yourself.', es: 'Terapia pública para mayores de 18. Puedes apuntarte directamente.' } } ] },
  ES: { nome: { pt: 'Espanha', en: 'Spain', es: 'España' }, idioma: 'es', emerg: ['112', ''], itens: [
    { t: 'Línea 024', n: '024', url: 'https://www.sanidad.gob.es/linea024/home.htm', d: { pt: 'Pra quem tem pensamentos de suicídio e pra quem está por perto. Gratuita, 24 horas, com sigilo.', en: 'For people with suicidal thoughts and those close to them. Free, 24 hours, confidential.', es: 'Para personas con pensamientos suicidas y sus allegados. Gratuita, 24 horas, confidencial.' } } ] },
  AR: { nome: { pt: 'Argentina', en: 'Argentina', es: 'Argentina' }, idioma: 'es', emerg: ['107', '911'], itens: [
    { t: 'Salud mental', n: '0800 999 0091', url: 'https://www.argentina.gob.ar/dispositivo-0800', d: { pt: 'Pra urgência de saúde mental, como angústia intensa. Gratuita, 24 horas, com sigilo.', en: 'For mental health emergencies, such as intense distress. Free, 24 hours, confidential.', es: 'Para urgencias de salud mental, como angustia intensa. Gratuita, 24 horas, confidencial.' } } ] },
  CL: { nome: { pt: 'Chile', en: 'Chile', es: 'Chile' }, idioma: 'es', emerg: ['131', 'SAMU'], itens: [
    { t: 'Línea *4141', n: '*4141', url: 'https://www.minsal.cl/ministerio-de-salud-anuncio-fono-4141-de-prevencion-del-suicidio/', d: { pt: 'Pra crise ligada a suicídio, com psicólogos. Gratuita, 24 horas, pelo celular.', en: 'For a crisis linked to suicide, with psychologists. Free, 24 hours, from a mobile.', es: 'Para una crisis asociada al suicidio, con psicólogos. Gratuita, 24 horas, desde el celular.' } } ] },
  XX: { nome: { pt: 'Outro país', en: 'Another country', es: 'Otro país' }, itens: [
    { t: 'Find a Helpline', url: 'https://findahelpline.com', d: { pt: 'Lista de linhas de apoio por país. Em emergência, ligue pro número de emergência de onde você está.', en: 'A directory of helplines by country. In an emergency, call your local emergency number.', es: 'Directorio de líneas de apoyo por país. En una emergencia, llama al número de emergencias de donde estás.' } } ] },
};
const MEDICO = {
  pt: ['Médico ou psicólogo', 'Conte há quanto tempo dura e o que isso atrapalha. Já é o suficiente pra começar.'],
  en: ['A doctor or psychologist', 'Say how long it has lasted and what it gets in the way of. That is enough to start.'],
  es: ['Médico o psicólogo', 'Cuenta cuánto tiempo lleva y qué te complica. Con eso basta para empezar.'],
};
const FONTES = [
  ['WHO', 'Anxiety disorders', 'https://www.who.int/news-room/fact-sheets/detail/anxiety-disorders'],
  ['NIMH', 'Generalized Anxiety Disorder', 'https://www.nimh.nih.gov/health/publications/generalized-anxiety-disorder-gad'],
  ['NHS', 'Generalised anxiety disorder (GAD)', 'https://www.nhs.uk/mental-health/conditions/generalised-anxiety-disorder-gad/'],
  ['Centre for Clinical Interventions', 'What? Me Worry!?! (módulos 1, 2 e 9)', 'https://cci.health.wa.gov.au/Resources/For-Clinicians/Generalised-Anxiety-and-Worry'],
  ['CNTW NHS, Maunder e Cameron', 'Anxiety: a self-help guide', 'https://selfhelp.cntw.nhs.uk/self-help-guides/anxiety/print/795'],
  ['HealthyWA', 'Anxiety: reversing the vicious cycle', 'https://healthywa.wa.gov.au/Articles/A_E/Anxiety-reversing-the-vicious-cycle'],
  ['Manual MSD', 'Considerações gerais sobre transtornos de ansiedade', 'https://www.msdmanuals.com/pt/casa/distúrbios-de-saúde-mental/transtornos-de-ansiedade-e-relacionados-a-fatores-estressantes/considerações-gerais-sobre-transtornos-de-ansiedade'],
  ['Harvard Health', 'Understanding the stress response', 'https://www.health.harvard.edu/staying-healthy/understanding-the-stress-response'],
  ['Einstein, D. A. (2014)', 'Intolerance of uncertainty: a review', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4204511'],
  ['InformedHealth.org', 'Cognitive behavioral therapy', 'https://www.ncbi.nlm.nih.gov/books/NBK279297/'],
  ['NHS', 'How CBT works', 'https://www.nhs.uk/conditions/cognitive-behavioural-therapy-cbt/how-it-works'],
  ['NHS', 'Tackling your worries', 'https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/tackling-your-worries'],
  ['NHS', 'Breathing exercises for stress', 'https://nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress'],
  ['Healthline', 'Leg shaking', 'https://www.healthline.com/health/leg-shaking'],
  ['Medical News Today', 'Shaky legs', 'https://www.medicalnewstoday.com/articles/326986.php'],
  ['NHS', 'Restless legs syndrome', 'https://www.nhs.uk/conditions/restless-legs-syndrome/symptoms'],
  ['Ministério da Saúde', 'SAMU 192', 'https://www.gov.br/saude/pt-br/composicao/saes/samu-192'],
];
if (typeof module !== 'undefined') module.exports = { PAISES, MEDICO, FONTES };
