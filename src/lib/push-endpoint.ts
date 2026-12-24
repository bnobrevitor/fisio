// Só serviços de push dos navegadores: o servidor faz POST para o endpoint, então aceitar um endereço qualquer
// deixaria um link vazado fazer o Fisio chamar servidores arbitrários.
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/, /^web\.push\.apple\.com$/, /\.push\.apple\.com$/];

export function isPushEndpoint(v: string) {
  try {
    const u = new URL(v);
    return u.protocol === 'https:' && !u.port && PUSH_HOSTS.some((h) => h.test(u.hostname));
  } catch {
    return false;
  }
}
