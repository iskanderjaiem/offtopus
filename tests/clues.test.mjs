// Extensions described in the 24 languages that have their own clues, see js/clues/. In order: an ad blocker,
// a password manager, a translator, a video downloader, a dark theme, a tab manager.
import { readdirSync } from 'node:fs';
import { CATEGORIES, classify } from '../js/classify.js';
import { LANGUAGES } from '../js/lang/names.js';
import { EXTENSIONS } from './extensions.mjs';

const WANTED = ['adblock', 'security', 'writing', 'media', 'look', 'productivity'];
const NAMES = {
  ar: ['مانع الإعلانات', 'مدير كلمات المرور', 'ترجمة الصفحات', 'تنزيل الفيديو', 'الوضع الليلي للمواقع', 'إدارة علامات التبويب'],
  cs: ['Blokování reklam', 'Správce hesel', 'Překladač stránek', 'Stahování videí', 'Tmavý režim', 'Správce karet a záložek'],
  da: ['Bloker alle reklamer', 'Adgangskodeadministrator', 'Oversæt sider', 'Hent video', 'Mørkt tema', 'Styr dine faner'],
  el: ['Αποκλεισμός διαφημίσεων', 'Διαχείριση κωδικών πρόσβασης', 'Μετάφραση σελίδων', 'Λήψη βίντεο', 'Σκοτεινό θέμα', 'Διαχείριση καρτελών'],
  fi: ['Estää kaikki mainokset', 'Salasanojen hallinta', 'Käännä sivuja', 'Lataa videoita', 'Tumma teema', 'Välilehtien hallinta'],
  he: ['חוסם פרסומות', 'מנהל סיסמאות', 'תרגום דפים', 'הורדת סרטונים', 'מצב לילה לאתרים', 'ניהול כרטיסיות'],
  hi: ['विज्ञापन ब्लॉकर', 'पासवर्ड मैनेजर', 'पेज अनुवाद', 'वीडियो डाउनलोड करें', 'डार्क मोड', 'टैब मैनेजर'],
  hu: ['Reklámblokkoló', 'Jelszókezelő', 'Oldalak fordítása', 'Videók letöltése', 'Sötét téma', 'Megnyitott lapok kezelése'],
  id: ['Pemblokir iklan', 'Pengelola kata sandi', 'Terjemahkan halaman', 'Unduh video', 'Mode malam untuk situs', 'Catatan dan pengingat'],
  ja: ['広告ブロッカー', 'パスワード管理', 'ページ翻訳', '動画をダウンロード', 'ダークモード', 'タブ管理'],
  ko: ['광고 차단기', '비밀번호 관리자', '페이지 번역기', '동영상 다운로드', '다크 모드', '탭 관리자'],
  nl: ['Blokkeert alle advertenties', 'Wachtwoordbeheer', 'Pagina’s vertalen', 'Video downloaden', 'Donker thema', 'Tabbladen beheren'],
  no: ['Blokkerer alle annonser', 'Passordbehandler', 'Oversett sider', 'Last ned video', 'Mørkt tema', 'Styr fanene dine: faner og bokmerker'],
  pl: ['Blokowanie reklam', 'Menedżer haseł', 'Tłumacz stron', 'Pobieranie filmów', 'Ciemny motyw', 'Menedżer kart i zakładek'],
  ro: ['Blochează toate reclamele', 'Manager de parole', 'Traducerea paginilor', 'Descărcare video', 'Temă întunecată', 'Notițe și sarcini'],
  ru: ['Блокировщик рекламы', 'Менеджер паролей', 'Переводчик страниц', 'Скачать видео', 'Тёмная тема', 'Менеджер вкладок'],
  sk: ['Blokovanie reklám', 'Správca hesiel', 'Prekladač stránok', 'Sťahovanie videí', 'Tmavý režim', 'Správca záložiek'],
  sv: ['Blockera alla annonser', 'Lösenordshanterare', 'Översätt sidor', 'Ladda ner video', 'Mörkt tema', 'Hantera dina flikar!'],
  th: ['บล็อกโฆษณา', 'ตัวจัดการรหัสผ่าน', 'แปลภาษาหน้าเว็บ', 'ดาวน์โหลดวิดีโอ', 'โหมดมืด', 'จัดการแท็บ'],
  tr: ['Reklam engelleyici', 'Parola yöneticisi', 'Sayfa çevirisi', 'Video indirici', 'Karanlık tema', 'Sekme yöneticisi'],
  uk: ['Блокувальник реклами', 'Менеджер паролів', 'Перекладач сторінок', 'Завантажити відео', 'Темна тема', 'Менеджер вкладок'],
  vi: ['Chặn mọi quảng cáo', 'Trình quản lý mật khẩu', 'Dịch thuật trang web', 'Tải video', 'Giao diện tối', 'Ghi chú và công việc'],
  zh_CN: ['广告拦截器', '密码管理器', '网页翻译', '视频下载', '深色模式', '标签页管理'],
  zh_TW: ['廣告封鎖工具', '密碼管理工具', '網頁翻譯', '影片下載', '深色模式', '分頁管理'],
};
// Ordinary words that look like clues
const OTHERS = [
  ['it', 'Accesso rapido ai siti preferiti'], ['ro', 'Ai toate stațiile aici'], ['hu', 'Ki mit tud'], ['he', 'תחנות אוטובוס'], ['ko', '학점 검사기'], ['ru', 'Отслеживание посылок'],
];

const wrong = [];
let checks = 0;
const check = (fine, message) => { checks++; if (!fine) wrong.push(message); };
const cluesOf = async (code) => (await import(`../js/clues/${code}.js`)).default;
const files = readdirSync(new URL('../js/clues/', import.meta.url)).map((f) => f.replace('.js', ''));

check(files.sort().join() === Object.keys(LANGUAGES).filter((code) => !['en', 'fr', 'de', 'es', 'it', 'pt'].includes(code)).sort().join(), `js/clues/ has ${files.join(' ')}`);
for (const code of files) {
  const clues = await cluesOf(code);
  for (const id of Object.keys(clues)) check(CATEGORIES.some((c) => c.id === id) || ['anywhere', 'before'].includes(id), `${code}: there is no group “${id}”`);
  check(NAMES[code]?.length === WANTED.length, `${code}: this test has no example`);
  NAMES[code]?.forEach((name, i) => { const got = classify({ name }, clues); check(got === WANTED[i], `${code}: “${name}” goes to ${got}, not to ${WANTED[i]}`); });
}
// These words must leave alone the extensions described in English or in the first six languages: written without
// its accents, the Vietnamese for “tab” is “the”.
const ENGLISH = [
  ['The Lucky Hat', 'Not all hats are lucky, but this one may include some luck, in an easy way'], ['Post It Later', 'Analyzes the posts and tells you when some of them elevate the mood'],
  ['File Cabinet', 'Protects any file and keeps it warm'], ['Aspect', 'A pretty good motivation for the main page'],
];
for (const code of files) {
  const clues = await cluesOf(code);
  for (const [id, list] of [['other', ENGLISH], ...Object.entries(EXTENSIONS)]) for (const [name, description, permissions] of list) {
    const got = classify({ name, description, permissions }, clues);
    check(got === id, `${code}: “${name}” goes to ${got}, not to ${id}`);
  }
}
for (const [code, name] of OTHERS) { const got = classify({ name }, code === 'it' ? undefined : await cluesOf(code)); check(got === 'other', `${code}: “${name}” goes to ${got}`); }

if (wrong.length) console.log(wrong.join('\n'));
console.log(`${checks - wrong.length} of ${checks} correct, in ${files.length} languages`);
if (wrong.length) process.exitCode = 1;
