import { notFound } from "next/navigation";
import { getPageData, type Event, type Person } from "@/lib/db";
import LangToggle from "./LangToggle";
import ModalWiring from "./ModalWiring";

export const dynamic = "force-dynamic";

/* ================= CONFIG ================= */
const COMPANY: Record<Lang, string> = { en: "TAG Solutions", ar: "تاج سوليوشنز" };

/* Gohar and Faizan. Faizan's own Calendly / WhatsApp / LinkedIn still needed. */
const HOSTS: Record<string, Host> = {
  gohar: {
    en: { name: "Gohar Naveed", role: "Founder" },
    ar: { name: "جوهر نويد", role: "المؤسس" },
    calendly: "https://calendly.com/contact-tagsolutionsltd/30min",
    whatsapp: ["+971 50 862 0567", "https://wa.me/971508620567"],
    linkedin: ["/in/gohar-naveed", "https://www.linkedin.com/in/gohar-naveed/"],
  },
  faizan: {
    en: { name: "Faizan Ahmed Abbas", role: "VP of Business Growth" },
    ar: { name: "فيضان أحمد عباس", role: "نائب الرئيس لنمو الأعمال" },
    calendly: "https://calendly.com/contact-tagsolutionsltd/30min", // TODO: Faizan's own
    whatsapp: ["+971 50 862 0567", "https://wa.me/971508620567"], // TODO: Faizan's own
    linkedin: ["/in/faizanahmedabbas", "https://www.linkedin.com/in/faizanahmedabbas/"],
  },
};

const EMAIL = ["contact@tagsolutionsltd.com", "mailto:contact@tagsolutionsltd.com"];
const COMPANY_LI = ["/company/tagsolutionsltd", "https://www.linkedin.com/company/tagsolutionsltd"];

/* ================= STRINGS ================= */
const T: Record<Lang, Strings> = {
  en: {
    dir: "ltr", other: "عربي", calTitle: "Our week at LEAP", booked: (n) => n + " meetings booked",
    meeting: "Meeting", pickup: "Pick up where we left off", book: "Book a call",
    discussed: "What we discussed", reach: "Or reach me here", notes: "Your notes",
    close: "Close", metWith: "You met", where: "LEAP · Riyadh<br>31 Aug – 3 Sep",
    days: ["Mon", "Tue", "Wed", "Thu"],
    labels: { wa: "WhatsApp", em: "Email", li: "LinkedIn", co: "Company" },
  },
  ar: {
    dir: "rtl", other: "EN", calTitle: "أسبوعنا في ليب", booked: (n) => n + " اجتماعاً محجوزاً",
    meeting: "اجتماع", pickup: "لنُكمل ما بدأناه", book: "احجز مكالمة",
    discussed: "ما ناقشناه", reach: "أو تواصل معي هنا", notes: "ملاحظاتك",
    close: "إغلاق", metWith: "التقيتَ بـ", where: "ليب · الرياض<br>٣١ أغسطس – ٣ سبتمبر",
    days: ["الاثنين", "الثلاثاء", "الأربعاء", "الخميس"],
    labels: { wa: "واتساب", em: "البريد الإلكتروني", li: "لينكدإن", co: "حساب الشركة" },
  },
};

/* ================= THE WEEK ================= */
const DAYS: [string, string, string][] = [
  ["31", "Aug", "أغسطس"], ["01", "Sep", "سبتمبر"], ["02", "Sep", "سبتمبر"], ["03", "Sep", "سبتمبر"],
];
const START = 8, END = 18;

const LOGO =
  "data:image/png;base64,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";

/* ================= HELPERS (ported from reference) ================= */
const esc = (s: unknown) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const mins = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
const initials = (n: string) => n.split(" ").slice(0, 2).map((w) => w[0]).join("");

type LaidOut = { e: Event; s: number; en: number; lane: number; total: number };

/* Group a day's meetings into clusters of overlapping events and assign each a lane,
   so two meetings at the same time render side by side instead of on top of each other. */
function layoutDay(evs: Event[]): LaidOut[] {
  const list = evs
    .map((e) => ({ e, s: mins(e[1]), en: mins(e[2]) } as LaidOut))
    .sort((a, b) => a.s - b.s);
  const out: LaidOut[] = [];
  let cluster: LaidOut[] = [], clusterEnd = -1;
  const flush = () => {
    const lanes: number[] = [];
    cluster.forEach((it) => {
      let li = lanes.findIndex((end) => end <= it.s);
      if (li === -1) { lanes.push(it.en); li = lanes.length - 1; }
      else lanes[li] = it.en;
      it.lane = li;
    });
    cluster.forEach((it) => { it.total = lanes.length; out.push(it); });
  };
  list.forEach((it) => {
    if (!cluster.length) { cluster = [it]; clusterEnd = it.en; return; }
    if (it.s < clusterEnd) { cluster.push(it); clusterEnd = Math.max(clusterEnd, it.en); }
    else { flush(); cluster = [it]; clusterEnd = it.en; }
  });
  if (cluster.length) flush();
  return out;
}

/* ================= RENDER (server-side) ================= */
function buildGrid(events: Event[], person: Person, t: Strings, lang: Lang) {
  let g = '<div class="corner"></div>';
  DAYS.forEach((d, i) => {
    g += '<div class="dayhead' + (i === person.day ? "" : " hide-sm") + '"><div class="dow">' + t.days[i]
      + '</div><div class="num">' + d[0] + '</div><div class="mon">' + (lang === "ar" ? d[2] : d[1]) + '</div></div>';
  });
  g += '<div class="gutter">';
  for (let hh = START; hh < END; hh++) g += '<div>' + String(hh).padStart(2, "0") + ':00</div>';
  g += '</div>';

  DAYS.forEach((_, i) => {
    g += '<div class="col' + (i === person.day ? "" : " hide-sm") + '">';
    for (let hh = START; hh < END; hh++) g += '<div class="hr"></div>';
    layoutDay(events.filter((e) => e[0] === i)).forEach((it) => {
      const e = it.e;
      const top = (it.s - START * 60) / 60, len = (it.en - it.s) / 60;
      const w = 100 / it.total;
      const st = 'top:calc(' + top + ' * var(--hour));height:calc(' + len + ' * var(--hour) - 3px);'
        + 'inset-inline-start:calc(' + (w * it.lane) + '% + 3px);width:calc(' + w + '% - 6px)';
      g += e[3] === "mine"
        ? '<div class="ev mine" id="mychip" style="' + st + '" tabindex="0" role="button"><div class="t">' + e[1] + '</div><div class="n">' + esc(person[lang].name) + '</div></div>'
        : '<div class="ev other" style="' + st + '"><div class="t">' + e[1] + '</div><div class="n">' + t.meeting + '</div></div>';
    });
    g += '</div>';
  });
  return g;
}

function buildModal(person: Person, host: Host, t: Strings, lang: Lang, events: Event[]) {
  const me = person[lang], h = host[lang];
  const ev = events.find((e) => e[3] === "mine")!;
  const d = DAYS[person.day];
  const av = person.photo
    ? '<img class="avatar" src="' + esc(person.photo) + '" alt="">'
    : '<div class="avatar">' + esc(initials(me.name)) + '</div>';
  const rows = [
    [t.labels.wa, host.whatsapp[0], host.whatsapp[1]],
    [t.labels.em, EMAIL[0], EMAIL[1]],
    [t.labels.li, host.linkedin[0], host.linkedin[1]],
    [t.labels.co, COMPANY_LI[0], COMPANY_LI[1]],
  ];

  return '<button class="close" id="close" aria-label="' + t.close + '">&times;</button>'
    + '<div class="who">' + av + '<div><div class="name" id="mname">' + esc(me.name) + '</div>'
    + '<div class="org">' + esc(me.org) + '</div></div></div>'
    + '<p class="note">' + esc(me.note) + '</p>'
    + '<p class="when">' + t.days[person.day] + ' ' + d[0] + ' ' + (lang === "ar" ? d[2] : d[1]) + ' · ' + ev[1] + '</p>'
    + '<div class="host">' + t.metWith + ' <a href="' + host.linkedin[1] + '" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">'
    + esc(h.name) + '</a> · ' + esc(h.role) + '</div>'
    + '<div class="book"><h2>' + t.pickup + '</h2>'
    + '<a class="cta" href="' + host.calendly + '" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">' + t.book + '</a></div>'
    + '<div class="more"><details><summary>' + t.discussed + '</summary><ul>'
    + me.details.map((x) => '<li>' + esc(x) + '</li>').join("")
    + '</ul></details></div>'
    + '<div class="contact"><h2>' + t.reach + '</h2>'
    + rows.map((r) => '<a href="' + r[2] + '" rel="noreferrer" referrerpolicy="no-referrer"><span class="lbl">'
      + esc(r[0]) + '</span><span class="val">' + esc(r[1]) + '</span></a>').join("")
    + '</div>';
}

/* ================= PAGE ================= */
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ host: string; token: string; name?: string[] }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { token } = await params;
  const { lang: rawLang } = await searchParams;
  const lang: Lang = rawLang === "ar" ? "ar" : "en";

  const data = await getPageData(token);
  if (!data) notFound();

  const { person, events } = data;
  const host = HOSTS[person.host];
  if (!host) notFound();

  const t = T[lang];
  const gridHtml = buildGrid(events, person, t, lang);
  const modalHtml = buildModal(person, host, t, lang, events);

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {/* Set dir/lang before paint on a direct load so RTL never flashes. */}
      <script
        dangerouslySetInnerHTML={{
          __html: `document.documentElement.dir=${JSON.stringify(t.dir)};document.documentElement.lang=${JSON.stringify(lang)}`,
        }}
      />

      <div className="bar">
        <div className="brand">
          <img src={LOGO} alt="" />
          <span id="co">{COMPANY[lang]}</span>
        </div>
        <div className="right">
          <div className="meta" id="barmeta" dangerouslySetInnerHTML={{ __html: t.where }} />
          <LangToggle label={t.other} lang={lang} />
        </div>
      </div>

      <div className="cal">
        <div className="calhead">
          <h1 id="caltitle">{t.calTitle}</h1>
          <span id="count">{t.booked(events.length)}</span>
        </div>
        <div className="grid" id="grid" dangerouslySetInnerHTML={{ __html: gridHtml }} />
      </div>

      <div className="scrim" id="scrim" role="dialog" aria-modal="true" aria-labelledby="mname">
        <div className="modal" id="modal" dangerouslySetInnerHTML={{ __html: modalHtml }} />
      </div>

      <button className="reopen" id="reopen" hidden>{t.notes}</button>

      <ModalWiring lang={lang} dir={t.dir} />
    </>
  );
}

/* ================= TYPES ================= */
type Lang = "en" | "ar";
type HostText = { name: string; role: string };
type Host = {
  en: HostText;
  ar: HostText;
  calendly: string;
  whatsapp: [string, string];
  linkedin: [string, string];
};
type Strings = {
  dir: string;
  other: string;
  calTitle: string;
  booked: (n: number) => string;
  meeting: string;
  pickup: string;
  book: string;
  discussed: string;
  reach: string;
  notes: string;
  close: string;
  metWith: string;
  where: string;
  days: string[];
  labels: { wa: string; em: string; li: string; co: string };
};

/* ================= STYLES (ported verbatim from reference/tag-leap.html) ================= */
const CSS = `
:root{
  --paper:#F5F3F1; --ink:#171717; --charcoal:#4F4A45;
  --line:#E2DFDB; --line-soft:#EDEBE8; --muted:#7A736D;
  --accent:#E46625; --accent-dark:#C4551C; --accent-soft:#FBEADF; --white:#fff;
  --body:"Manrope",sans-serif;
  --mono:"IBM Plex Mono",ui-monospace,monospace;
  --hour:58px;
}
:root[dir="rtl"]{ --body:"IBM Plex Sans Arabic",sans-serif }
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--paper);color:var(--ink);font-family:var(--body);line-height:1.5;-webkit-font-smoothing:antialiased}

.bar{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:13px 22px;border-bottom:1px solid var(--line);background:var(--white);position:sticky;top:0;z-index:5}
.brand{display:flex;align-items:center;gap:9px;font-weight:600;font-size:15px;color:var(--charcoal)}
.brand img{width:27px;height:27px;flex-shrink:0}
.right{display:flex;align-items:center;gap:14px}
.meta{font-size:11px;color:var(--muted);text-align:end;line-height:1.45}
.lang{border:1px solid var(--line);background:none;border-radius:999px;padding:6px 13px;font-size:13px;cursor:pointer;color:var(--charcoal);font-family:"IBM Plex Sans Arabic",sans-serif;white-space:nowrap}
.lang:hover{border-color:var(--accent);color:var(--accent)}

.cal{padding:20px 22px 60px;max-width:1080px;margin:0 auto}
.calhead{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:16px}
.calhead h1{font-size:25px;font-weight:600;letter-spacing:-.02em;color:var(--charcoal)}
:root[dir="rtl"] .calhead h1{letter-spacing:0}
.calhead span{font-size:12px;color:var(--muted)}

.grid{display:grid;grid-template-columns:46px repeat(4,1fr);border:1px solid var(--line);border-radius:12px;background:var(--white);overflow:hidden}
.dayhead{padding:10px 6px;text-align:center;border-inline-start:1px solid var(--line-soft);border-bottom:1px solid var(--line)}
.dayhead .dow{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
:root[dir="rtl"] .dayhead .dow{letter-spacing:0;text-transform:none;font-size:11px}
.dayhead .num{font-size:17px;margin-top:2px;font-family:var(--mono);color:var(--charcoal)}
.dayhead .mon{font-size:10px;color:var(--muted)}
.corner{border-bottom:1px solid var(--line)}
.gutter{border-inline-end:1px solid var(--line-soft)}
.gutter div{height:var(--hour);font-family:var(--mono);font-size:10px;color:var(--muted);text-align:end;padding-inline-end:7px;transform:translateY(-6px)}
.col{position:relative;border-inline-start:1px solid var(--line-soft)}
.col .hr{height:var(--hour);border-bottom:1px solid var(--line-soft)}

.ev{position:absolute;border-radius:6px;padding:5px 7px;overflow:hidden}
.ev .t{font-family:var(--mono);font-size:10px;opacity:.7}
.ev .n{font-size:12px;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ev.other{background:var(--line-soft);color:var(--charcoal)}
.ev.mine{background:var(--accent);color:#fff;cursor:pointer;box-shadow:0 0 0 3px rgba(228,102,37,.18)}
.ev.mine .t{opacity:.85}

.scrim{position:fixed;inset:0;background:rgba(23,23,23,.46);display:flex;align-items:center;justify-content:center;padding:20px;z-index:10;overflow-y:auto}
.scrim[hidden]{display:none}
.modal{background:var(--white);border-radius:16px;width:100%;max-width:430px;padding:26px 24px;position:relative;margin:auto}
.close{position:absolute;top:14px;inset-inline-end:14px;width:30px;height:30px;border:none;background:none;color:var(--muted);font-size:19px;cursor:pointer;border-radius:6px;line-height:1}
.close:hover{background:var(--paper)}

.who{display:flex;align-items:center;gap:12px;margin-bottom:18px}
.avatar{width:52px;height:52px;border-radius:50%;flex-shrink:0;object-fit:cover;background:var(--accent-soft);color:var(--accent-dark);display:flex;align-items:center;justify-content:center;font-family:var(--mono);font-size:15px}
.who .name{font-weight:600;font-size:15px}
.who .org{font-size:13px;color:var(--muted)}
.note{font-size:21px;line-height:1.4;letter-spacing:-.015em;font-weight:500;color:var(--charcoal)}
:root[dir="rtl"] .note{letter-spacing:0;line-height:1.6}
.when{font-family:var(--mono);font-size:11px;color:var(--muted);margin-top:10px}
:root[dir="rtl"] .when{font-family:var(--body);font-size:12px}

.host{display:flex;align-items:center;gap:7px;margin-top:14px;padding-top:14px;border-top:1px solid var(--line-soft);font-size:12px;color:var(--muted)}
.host a{color:var(--accent-dark);text-decoration:none}
.host a:hover{text-decoration:underline}

.book{margin-top:20px;padding-top:18px;border-top:1px solid var(--line)}
.book h2{font-size:13px;font-weight:400;color:var(--muted);margin-bottom:11px}
.cta{display:block;text-align:center;text-decoration:none;background:var(--accent);color:#fff;border-radius:10px;padding:14px 16px;font-size:15px;font-weight:600;transition:background .16s}
.cta:hover,.cta:focus-visible{background:var(--accent-dark)}

.more{margin-top:18px;border-top:1px solid var(--line)}
.more details{padding:14px 0 0}
.more summary{cursor:pointer;font-size:13px;color:var(--accent-dark);list-style:none;display:flex;justify-content:space-between;font-weight:500}
.more summary::-webkit-details-marker{display:none}
.more summary::after{content:"+";font-family:var(--mono)}
.more details[open] summary::after{content:"–"}
.more ul{list-style:none;margin-top:11px;display:flex;flex-direction:column;gap:9px}
.more li{font-size:13px;color:var(--muted);line-height:1.65;padding-inline-start:15px;position:relative}
.more li::before{content:"";position:absolute;inset-inline-start:0;top:9px;width:4px;height:4px;border-radius:50%;background:var(--accent)}

.contact{margin-top:16px;padding-top:16px;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:9px}
.contact h2{font-size:13px;font-weight:400;color:var(--muted);margin-bottom:3px}
.contact a{display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--ink);font-size:13px}
.contact a:hover{color:var(--accent-dark)}
.contact .lbl{font-size:11px;color:var(--muted);width:88px;flex-shrink:0}
.contact .val{direction:ltr;unicode-bidi:embed}

.reopen{position:fixed;inset-inline-end:20px;bottom:20px;z-index:6;background:var(--accent);color:#fff;border:none;border-radius:999px;padding:13px 21px;font-family:var(--body);font-weight:600;font-size:14px;cursor:pointer}
.reopen[hidden]{display:none}
a:focus-visible,button:focus-visible,summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px}

@media (max-width:680px){
  :root{--hour:52px}
  .cal{padding:16px 12px 40px}
  .grid{grid-template-columns:40px 1fr}
  .hide-sm{display:none}
  .modal{padding:22px 18px}
  .note{font-size:19px}
  .bar{padding:11px 14px}
  .meta{display:none}
}
@media (prefers-reduced-motion:no-preference){
  .modal{animation:rise .34s cubic-bezier(.2,.7,.3,1) both}
  @keyframes rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
}
`;
