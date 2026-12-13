import { readFile } from "node:fs/promises";
const footer = (await readFile(new URL("../components/2026-12-13-footer.html", import.meta.url), "utf8")).replace(/\r\n/g, "\n").trim();
const css = '<link rel="stylesheet" href="/2026-12-13-footer-guides.css">';
const script = '<script src="/2026-12-13-footer.js" defer></script>';
export function sharedFooter(html) {
  const existing=html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi)||[];
  if(existing.length!==1)throw new Error("Expected exactly one site footer, got "+existing.length);
  html=html.replace(existing[0],footer);
  if(!html.includes(css))html=html.replace('</head>',css+'\n'+script+'\n</head>');
  // The privacy page previously lacked the existing consent-settings component.
  if(!html.includes('src="/2026-10-18-measurement.js"')) {
    html=html.replace('</head>','<script src="/2026-10-18-measurement.js" defer></script>\n</head>');
  }
  return html;
}
export function guideDateUI(html,kind) {
  html=html.replace(/<body([^>]*)>/i,(_,attributes)=>{
    if(/class=/.test(attributes))return '<body'+attributes.replace(/class="([^"]*)"/,(_,classes)=>'class="'+[...new Set([...classes.split(/\s+/),kind])].filter(Boolean).join(' ')+'"')+'>';
    return '<body'+attributes+' class="'+kind+'">';
  });
  return html.replace(/(<p\b[^>]*class="[^"]*\btag\b[^"]*"[^>]*>)([\s\S]*?)(<\/p>)/g,(all,start,inner,end)=>{
    if(!/<time\b/.test(inner)||inner.includes('class="guide-published"'))return all;
    if(/^\s*<time\b[\s\S]*<\/time>\s*$/.test(inner)){
      if(!start.includes('guide-published'))start=start.replace(/class="([^"]*)"/,'class="$1 guide-published"');
      if(!/\bhidden\b/.test(start))start=start.replace(/>$/,' hidden>');
      return start+inner+end;
    }
    inner=inner.replace(/(\s*·\s*)(<time\b[^>]*>[\s\S]*?<\/time>)/g,'<span class="guide-published" hidden>$1$2</span>');
    return start+inner+end;
  });
}
