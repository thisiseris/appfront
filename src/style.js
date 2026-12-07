export function css(accent) {
  return `:root{--accent:${accent};--bg:#ffffff;--bg2:#f5f5f7;--fg:#1d1d1f;--muted:#6e6e73;--line:rgba(0,0,0,.1);--card:#ffffff;--radius:22px;--shadow:0 10px 40px rgba(0,0,0,.08)}
@media (prefers-color-scheme:dark){:root{--bg:#000;--bg2:#111113;--fg:#f5f5f7;--muted:#a1a1a6;--line:rgba(255,255,255,.14);--card:#1c1c1e;--shadow:0 10px 40px rgba(0,0,0,.5)}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--fg);font:17px/1.55 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased}
a{color:var(--accent)}img{max-width:100%;display:block}
.wrap{max-width:1080px;margin:0 auto;padding:0 24px}
.nav{display:flex;align-items:center;justify-content:space-between;padding:18px 0}
.brand{display:flex;align-items:center;gap:10px;font-weight:600;color:var(--fg);text-decoration:none}
.brand img{width:32px;height:32px;border-radius:8px}
.nav-links{display:flex;gap:20px;font-size:15px}.nav-links a{color:var(--muted);text-decoration:none}.nav-links a:hover{color:var(--fg)}
.hero{display:grid;grid-template-columns:1.1fr .9fr;gap:48px;align-items:center;padding:48px 0 72px}
.hero-icon{width:112px;height:112px;border-radius:25px;box-shadow:var(--shadow);margin-bottom:24px}
h1{font-size:clamp(38px,6vw,64px);line-height:1.05;letter-spacing:-.025em;margin:0 0 14px}
.tagline{font-size:clamp(19px,2.4vw,24px);color:var(--muted);margin:0 0 26px;max-width:32em}
.cta{display:flex;flex-wrap:wrap;align-items:center;gap:18px}
.badge img{height:54px;width:auto}
.meta{display:flex;flex-wrap:wrap;gap:6px 16px;color:var(--muted);font-size:15px;margin-top:20px}
.stars{position:relative;display:inline-block;color:var(--line);letter-spacing:2px;font-size:17px;line-height:1}
.stars span{position:absolute;inset:0;overflow:hidden;white-space:nowrap;color:#ff9f0a}
.device{justify-self:center;width:min(300px,80vw);border-radius:44px;padding:10px;background:#1d1d1f;box-shadow:0 30px 80px rgba(0,0,0,.25)}
.device img{border-radius:34px;width:100%}
section{padding:64px 0;border-top:1px solid var(--line)}
h2{font-size:clamp(28px,4vw,40px);letter-spacing:-.02em;margin:0 0 28px;line-height:1.1}
.shots{display:flex;gap:18px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 4px 20px;margin:0 -4px}
.shots img{height:min(560px,70vh);width:auto;border-radius:24px;scroll-snap-align:start;box-shadow:var(--shadow);border:1px solid var(--line)}
.prose{max-width:46em}.prose p{margin:0 0 1em}.prose ul{padding-left:1.2em;margin:0 0 1em}.prose li{margin:.25em 0}
details summary{cursor:pointer;color:var(--accent);font-weight:600;list-style:none;margin-top:4px}details summary::-webkit-details-marker{display:none}details[open] summary{display:none}
.reviews{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:18px}
.review{background:var(--bg2);border-radius:var(--radius);padding:24px;margin:0}
.review h3{font-size:17px;margin:10px 0 6px}.review p{margin:0 0 12px;color:var(--fg)}.review cite{color:var(--muted);font-style:normal;font-size:14px}
.facts{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:22px 32px;margin:0}
.facts div{border-top:1px solid var(--line);padding-top:12px}.facts dt{color:var(--muted);font-size:14px}.facts dd{margin:4px 0 0;font-weight:500;overflow-wrap:anywhere}
.notes{background:var(--bg2);border-radius:var(--radius);padding:24px 28px;max-width:46em}.notes .ver{color:var(--muted);font-size:15px;margin:0 0 10px}
.final{text-align:center}.final img.hero-icon{margin:0 auto 20px}.final .cta{justify-content:center}
footer{border-top:1px solid var(--line);padding:36px 0 48px;color:var(--muted);font-size:14px}
footer .cols{display:flex;flex-wrap:wrap;justify-content:space-between;gap:20px}
footer a{color:var(--muted)}footer nav{display:flex;flex-wrap:wrap;gap:8px 18px}
.langs{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:14px}.langs a[aria-current]{color:var(--fg);font-weight:600;text-decoration:none}
.page{padding:32px 0 72px}.page h1{font-size:clamp(34px,5vw,48px)}.page h2{font-size:24px;margin:36px 0 12px}.page h3{font-size:19px;margin:28px 0 8px}
.page .lead{color:var(--muted);font-size:19px;max-width:40em}
.card{background:var(--bg2);border-radius:var(--radius);padding:24px 28px;margin:18px 0}
.button{display:inline-block;background:var(--accent);color:#fff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:980px}
.faq details{border-bottom:1px solid var(--line);padding:16px 0}.faq summary{color:var(--fg);font-weight:600}.faq details[open] summary{display:block;margin-bottom:8px}
.gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:16px}
.gallery a{display:block;text-decoration:none;color:var(--muted);font-size:13px}.gallery img{border-radius:14px;border:1px solid var(--line);margin-bottom:6px}
.copy{white-space:pre-wrap;background:var(--bg2);border-radius:14px;padding:16px 18px;font-size:15px;margin:8px 0 22px}
.small{font-size:14px;color:var(--muted)}
@media (max-width:820px){.hero{grid-template-columns:1fr;text-align:center;padding-top:24px}.hero-icon{margin:0 auto 20px}.tagline{margin-left:auto;margin-right:auto}.cta,.meta{justify-content:center}.nav-links{display:none}.device{display:none}}
[dir=rtl] .prose ul{padding-left:0;padding-right:1.2em}
`;
}
