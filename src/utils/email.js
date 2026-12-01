// Строгая проверка адреса при регистрации. Правила те же, что на сервере (Common/EmailRules.cs):
// только латиница, цифры и одиночные . _ % + - в имени ящика; домен с зоной из 2-24 букв.
// Что ящик настоящий, подтверждает только письмо со ссылкой.
const STRICT_EMAIL_RE = /^[a-zA-Z0-9]+([._%+-][a-zA-Z0-9]+)*@([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,24}$/

export function isStrictEmail(value) {
  const v = String(value ?? '').trim()
  if (v.length > 254) return false
  const at = v.indexOf('@')
  if (at < 1 || at > 64) return false
  return STRICT_EMAIL_RE.test(v)
}
