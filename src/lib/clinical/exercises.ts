// Biblioteca de exercícios domiciliares (instruções resumidas, escritas para o paciente).

export type Exercise = {
  key: string;
  name: string;
  region: string;
  how: string;
  sets: string;
  reps: string;
  hold?: string;
};

export const EXERCISES: Exercise[] = [
  // Cervical
  { key: 'cerv_retracao', name: 'Retração cervical (queixo para trás)', region: 'Cervical', how: 'Sentado com a coluna ereta, leve o queixo para trás como se fizesse "papada", sem inclinar a cabeça. Volte devagar.', sets: '2', reps: '10', hold: '5 s' },
  { key: 'cerv_along_lat', name: 'Alongamento lateral do pescoço', region: 'Cervical', how: 'Incline a orelha em direção ao ombro, mantendo o ombro oposto relaxado para baixo. Repita para o outro lado.', sets: '1', reps: '3 cada lado', hold: '30 s' },
  { key: 'cerv_rotacao', name: 'Rotação cervical ativa', region: 'Cervical', how: 'Gire a cabeça devagar para olhar por cima de um ombro e depois do outro, sem dor.', sets: '2', reps: '10' },
  // Ombro
  { key: 'ombro_pendular', name: 'Pendular de Codman', region: 'Ombro', how: 'Apoie a mão boa numa mesa, incline o tronco e deixe o braço afetado solto. Faça pequenos círculos com o corpo, deixando o braço balançar.', sets: '2', reps: '1 min' },
  { key: 'ombro_re_faixa', name: 'Rotação externa com faixa elástica', region: 'Ombro', how: 'Cotovelo junto ao corpo dobrado a 90°, segure a faixa e gire o antebraço para fora, devagar, e volte.', sets: '3', reps: '12' },
  { key: 'ombro_ri_faixa', name: 'Rotação interna com faixa elástica', region: 'Ombro', how: 'Cotovelo junto ao corpo a 90°, puxe a faixa trazendo o antebraço para a barriga e volte devagar.', sets: '3', reps: '12' },
  { key: 'ombro_escalada', name: 'Escalada na parede', region: 'Ombro', how: 'De frente para a parede, suba os dedos devagar até onde conseguir sem dor forte. Desça do mesmo jeito.', sets: '2', reps: '10' },
  { key: 'ombro_bastao', name: 'Flexão assistida com bastão', region: 'Ombro', how: 'Deitado de barriga para cima, segure um bastão com as duas mãos e leve acima da cabeça com ajuda do braço bom.', sets: '2', reps: '10' },
  { key: 'escap_retracao', name: 'Retração escapular', region: 'Ombro', how: 'Aproxime as escápulas (omoplatas) uma da outra, como se segurasse um lápis entre elas. Mantenha e solte.', sets: '3', reps: '10', hold: '5 s' },
  // Cotovelo/punho/mão
  { key: 'punho_ext_halter', name: 'Extensão de punho com peso', region: 'Cotovelo/punho', how: 'Antebraço apoiado na mesa com a palma para baixo, levante o peso dobrando o punho para cima e desça em 3 segundos.', sets: '3', reps: '15' },
  { key: 'punho_along_flex', name: 'Alongamento dos flexores do punho', region: 'Cotovelo/punho', how: 'Braço esticado à frente com a palma para cima; com a outra mão puxe os dedos para baixo.', sets: '1', reps: '3', hold: '30 s' },
  { key: 'mao_bolinha', name: 'Apertar bolinha', region: 'Cotovelo/punho', how: 'Aperte uma bolinha macia com toda a mão, segure e solte devagar.', sets: '3', reps: '10', hold: '3 s' },
  // Coluna lombar / tronco
  { key: 'lomb_joelho_peito', name: 'Joelho ao peito', region: 'Lombar', how: 'Deitado de barriga para cima, abrace um joelho trazendo-o ao peito. Troque de perna.', sets: '1', reps: '3 cada lado', hold: '20 s' },
  { key: 'lomb_gato_camelo', name: 'Gato-camelo', region: 'Lombar', how: 'Em quatro apoios, arredonde as costas olhando para o umbigo, depois afunde a coluna olhando para frente. Movimento lento.', sets: '2', reps: '10' },
  { key: 'lomb_ponte', name: 'Ponte (elevação de quadril)', region: 'Lombar', how: 'Deitado com joelhos dobrados, contraia o abdômen e os glúteos e levante o quadril até alinhar com joelhos e ombros.', sets: '3', reps: '12', hold: '3 s' },
  { key: 'lomb_bird_dog', name: 'Perdigueiro (bird-dog)', region: 'Lombar', how: 'Em quatro apoios, estenda um braço e a perna oposta mantendo a coluna parada. Alterne os lados.', sets: '3', reps: '8 cada lado', hold: '3 s' },
  { key: 'lomb_prancha', name: 'Prancha frontal', region: 'Lombar', how: 'Apoiado nos antebraços e pontas dos pés (ou joelhos), mantenha o corpo reto sem afundar o quadril.', sets: '3', reps: '1', hold: '20–30 s' },
  { key: 'lomb_mckenzie', name: 'Extensão em prono (McKenzie)', region: 'Lombar', how: 'Deitado de bruços, apoie as mãos ao lado dos ombros e estique os braços levantando o tronco, deixando o quadril no chão.', sets: '2', reps: '10' },
  { key: 'lomb_ativacao_tva', name: 'Ativação do abdômen profundo', region: 'Lombar', how: 'Deitado com joelhos dobrados, puxe levemente o umbigo para dentro sem prender a respiração.', sets: '3', reps: '10', hold: '10 s' },
  // Quadril
  { key: 'quad_abd_lateral', name: 'Abdução de quadril deitado de lado', region: 'Quadril', how: 'Deitado de lado, perna de baixo dobrada; levante a perna de cima esticada, sem rodar o quadril para trás.', sets: '3', reps: '12' },
  { key: 'quad_concha', name: 'Concha (clamshell)', region: 'Quadril', how: 'Deitado de lado com joelhos dobrados e pés juntos, abra o joelho de cima como uma concha, sem mexer a pelve.', sets: '3', reps: '15' },
  { key: 'quad_along_flex', name: 'Alongamento do flexor do quadril', region: 'Quadril', how: 'Em posição de afundo com um joelho no chão, leve o quadril para frente até sentir alongar a frente da coxa de trás.', sets: '1', reps: '3 cada lado', hold: '30 s' },
  { key: 'quad_along_piriforme', name: 'Alongamento do piriforme', region: 'Quadril', how: 'Deitado, cruze o tornozelo sobre o joelho oposto e puxe a coxa de baixo em direção ao peito.', sets: '1', reps: '3 cada lado', hold: '30 s' },
  // Joelho
  { key: 'joelho_isometria_quad', name: 'Isometria de quadríceps', region: 'Joelho', how: 'Sentado com a perna esticada e uma toalha enrolada embaixo do joelho, empurre o joelho contra a toalha contraindo a coxa.', sets: '3', reps: '10', hold: '5 s' },
  { key: 'joelho_slr', name: 'Elevação da perna estendida', region: 'Joelho', how: 'Deitado, uma perna dobrada; a outra esticada com a coxa contraída sobe até a altura do joelho oposto e desce devagar.', sets: '3', reps: '12' },
  { key: 'joelho_agachamento', name: 'Mini-agachamento', region: 'Joelho', how: 'Em pé com apoio, dobre os joelhos até cerca de 45° levando o quadril para trás, sem passar os joelhos dos pés.', sets: '3', reps: '12' },
  { key: 'joelho_sentar_levantar', name: 'Sentar e levantar da cadeira', region: 'Joelho', how: 'Levante da cadeira sem usar as mãos, se possível, e sente devagar.', sets: '3', reps: '10' },
  { key: 'joelho_step', name: 'Subida no degrau', region: 'Joelho', how: 'Suba num degrau baixo com a perna afetada, controlando para o joelho não cair para dentro, e desça devagar.', sets: '3', reps: '10' },
  { key: 'joelho_along_isquios', name: 'Alongamento de posteriores da coxa', region: 'Joelho', how: 'Sentado com uma perna esticada, incline o tronco para frente com a coluna reta até sentir alongar atrás da coxa.', sets: '1', reps: '3 cada lado', hold: '30 s' },
  // Tornozelo/pé
  { key: 'torn_alfabeto', name: 'Alfabeto com o pé', region: 'Tornozelo/pé', how: 'Sentado, desenhe as letras do alfabeto no ar com a ponta do pé.', sets: '1', reps: '1 alfabeto' },
  { key: 'torn_panturrilha', name: 'Elevação dos calcanhares', region: 'Tornozelo/pé', how: 'Em pé com apoio, fique na ponta dos pés e desça em 3 segundos.', sets: '3', reps: '15' },
  { key: 'torn_along_panturrilha', name: 'Alongamento de panturrilha na parede', region: 'Tornozelo/pé', how: 'Mãos na parede, perna de trás esticada com o calcanhar no chão; incline o corpo para frente.', sets: '1', reps: '3 cada lado', hold: '30 s' },
  { key: 'torn_equilibrio', name: 'Equilíbrio em um pé', region: 'Tornozelo/pé', how: 'Perto de um apoio, fique em um pé só. Para dificultar, feche os olhos ou use uma almofada.', sets: '3', reps: '1 cada lado', hold: '30 s' },
  { key: 'pe_toalha', name: 'Puxar toalha com os dedos', region: 'Tornozelo/pé', how: 'Sentado, com o pé sobre uma toalha no chão, puxe a toalha encolhendo os dedos.', sets: '2', reps: '1 min' },
  // Respiratório / geriatria
  { key: 'resp_diafragmatica', name: 'Respiração diafragmática', region: 'Respiratório', how: 'Mão na barriga: puxe o ar pelo nariz enchendo a barriga e solte pela boca devagar, com os lábios semicerrados.', sets: '3', reps: '10' },
  { key: 'resp_freno_labial', name: 'Freno labial', region: 'Respiratório', how: 'Inspire pelo nariz em 2 tempos e solte o ar pela boca em 4 tempos, como se fosse assobiar.', sets: '3', reps: '10' },
  { key: 'resp_incentivador', name: 'Incentivador respiratório', region: 'Respiratório', how: 'Sentado, solte o ar, coloque o bocal e puxe o ar devagar e fundo para subir as bolinhas/pistão. Segure e solte.', sets: '3', reps: '10', hold: '3 s' },
  { key: 'ger_marcha_estacionaria', name: 'Marcha estacionária', region: 'Respiratório', how: 'Perto de um apoio, marche no lugar levantando bem os joelhos.', sets: '2', reps: '1 min' },
  { key: 'ger_tandem', name: 'Caminhar pé ante pé', region: 'Respiratório', how: 'Ao lado de uma parede, caminhe colocando o calcanhar encostado na ponta do outro pé.', sets: '2', reps: '10 passos' },
];

export const EXERCISE_REGIONS = [...new Set(EXERCISES.map((e) => e.region))];
export const EXERCISES_BY_KEY: Record<string, Exercise> = Object.fromEntries(EXERCISES.map((e) => [e.key, e]));

export type ProgramItem = {
  key?: string;
  name: string;
  sets: string;
  reps: string;
  hold: string;
  frequency: string;
  notes: string;
  /** Link https de um vídeo (YouTube aparece embutido; outros abrem em nova aba). */
  video?: string;
};

/** Id de 11 caracteres de um link do YouTube (watch, youtu.be, shorts, embed); null se não for YouTube. */
export function youtubeId(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^(www\.|m\.)/, '');
  const id =
    host === 'youtu.be'
      ? u.pathname.slice(1)
      : host === 'youtube.com' || host === 'youtube-nocookie.com'
        ? (u.searchParams.get('v') ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1] ?? '')
        : '';
  return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}

export function readProgramItems(raw: unknown): ProgramItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((x): x is ProgramItem => typeof x === 'object' && x !== null && typeof (x as ProgramItem).name === 'string');
}
