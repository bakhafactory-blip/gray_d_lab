// Update scripts/blog-posts.json, then run node scripts/build-blog.mjs.
// Check the committed output with node scripts/build-blog.mjs --check.
// New article HTML must contain blog:head, blog:schema, blog:title and
// blog:footer comment pairs. Edit the prose outside these generated regions.
import { readFile, writeFile } from "node:fs/promises";
import { sharedFooter, guideDateUI } from "./2026-12-13-footer-component.mjs";

const origin = "https://graydlab.ai.kr";
const publicPaths = JSON.parse(await readFile(new URL("2026-12-12-public-paths.json", import.meta.url), "utf8"));
function publicPath(path) { return publicPaths[path] || "/" + path.replace(/^\/+/, ""); }

const suffix = "그레이디랩 (GRaY D. Lab)";
const author = {
  "@type": "Person",
  name: "감우식 (Kris W)",
  url: origin + "/kris-w"
};

function escape(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function updateRegion(html, name, content) {
  const start = "<!-- blog:" + name + ":start -->";
  const end = "<!-- blog:" + name + ":end -->";
  const first = html.indexOf(start);
  const last = html.indexOf(end);
  if (first < 0 || last < first || html.lastIndexOf(start) !== first || html.lastIndexOf(end) !== last) {
    throw new Error("Missing or duplicated generated region: " + name);
  }
  return html.slice(0, first + start.length) + "\n" + content + "\n" + html.slice(last);
}

function link(path, text) {
  return '<a href="' + escape(publicPath(path)) + '">' + escape(text) + "</a>";
}

function publishPost(html, post, related, guidePath) {
  const url = origin + publicPath(post.path);
  const title = post.metaTitle || post.title + " | " + suffix;
  const meta = (key, value) =>
    '<meta ' + (key.startsWith("og:") ? "property" : "name") + '="' + key + '" content="' + escape(value) + '">';
  const schema = {
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    inLanguage: "ko",
    datePublished: post.published,
    ...(post.modified ? { dateModified: post.modified } : {}),
    mainEntityOfPage: url,
    image: post.image,
    author: post.sourceManuscript ? { ...author, affiliation: { "@id": origin + "/#organization", "@type": "Organization", name: "GRaY D. Lab" } } : author,
    ...(post.tags ? { keywords: post.tags } : {}),
    publisher: { "@type": "Organization", "@id": origin + "/#organization", name: "그레이디랩 (GRaY D. Lab)", url: origin + "/" }
  };
  const breadcrumb = { "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "홈", item: origin + "/" },
    { "@type": "ListItem", position: 2, name: "제작 가이드", item: origin + publicPath(guidePath) },
    { "@type": "ListItem", position: 3, name: post.title, item: url }
  ] };
  const graph = { "@context": "https://schema.org", "@graph": [schema, breadcrumb] };
  if (post.faq) graph["@graph"].push(post.faq);
  if (post.faq) {
    for (const { name, acceptedAnswer } of post.faq.mainEntity) {
      if (!html.includes(escape(name)) || !html.includes(escape(acceptedAnswer.text))) {
        throw new Error("FAQ schema and visible copy disagree: " + post.path + " / " + name);
      }
    }
  }
  html = updateRegion(html, "head", [
    "<title>" + escape(title) + "</title>",
    meta("description", post.description),
    '<link rel="canonical" href="' + escape(url) + '">',
    meta("og:type", "article"),
    meta("og:title", title),
    meta("og:description", post.description),
    meta("og:url", url),
    meta("og:site_name", "GRaY D. Lab"),
    meta("og:image", post.ogImage),
    ...(post.tags ? [meta("keywords", post.tags), meta("twitter:image", post.ogImage)] : [])
  ].join("\n"));
  html = updateRegion(html, "schema",
    '<script type="application/ld+json">\n' +
    JSON.stringify(graph, null, 2).replace(/</g, "\\u003c") + "\n</script>");
  html = updateRegion(html, "title", "<h1>" + escape(post.title) + "</h1>");
  return updateRegion(html, "footer", [
    ...(post.sourceManuscript ? [] : ["<div class=\"post-outro\">\n  <p><strong>그레이디랩(GRaY D. Lab)</strong>은 AI 패션·광고 영상을 제작하는 스튜디오입니다. 기획·스토리보드·AI 비주얼 생성·편집·마스터링까지 직접 수행합니다.</p>\n  <p>글: 감우식(Kris W) · <a href=\"/kris-w\">프로필</a> · <a href=\"/projects\">제작 사례</a></p>\n  <p>채널: <a href=\"https://www.youtube.com/@gray_d_lab\" target=\"_blank\" rel=\"noopener\">YouTube</a> · <a href=\"https://www.instagram.com/gray_d_lab/\" target=\"_blank\" rel=\"noopener\">Instagram</a> · <a href=\"https://blog.naver.com/gray_d_lab\" target=\"_blank\" rel=\"noopener\">네이버 블로그</a></p>\n</div>"]),
    '<nav aria-labelledby="related-guides-title">',
    '  <h2 id="related-guides-title">함께 보면 좋은 제작 가이드</h2>',
    ...(related.length ? [
      "  <ul>",
      ...related.map(item => "    <li>" + link(item.path, item.title) + "</li>"),
      "  </ul>"
    ] : []),
    "  <p>" + link(guidePath, "제작 가이드 전체 보기") + ' · <a href="https://blog.naver.com/gray_d_lab" target="_blank" rel="noopener">네이버 블로그에서 더 보기 ↗</a></p>',
    "</nav>",
    '<p>관련 서비스: ' + post.services.map(([url, label]) => '<a href="' + escape(url) + '">' + escape(label) + '</a>').join(" · ") + '</p>',
    '<section class="inquiry" aria-labelledby="guide-inquiry-title">',
    '  <h2 id="guide-inquiry-title">프로젝트 제작 상담</h2>',
    '  <a class="cta" href="/inquiry" data-event="quote_request_click">제작 문의하기 →</a>',
    "</section>"
  ].join("\n"));
}

function card(post, heading, withDate = false) {
  return (withDate ? '<article class="card">' : "<article>") +
    "<" + heading + ">" + link(post.path, post.title) + "</" + heading + ">" +
    "<p>" + escape(post.description) + "</p></article>";
}

function sitemapEntry(path, date) {
  return "  <url><loc>" + escape(origin + publicPath(path)) + "</loc><lastmod>" +
    escape(date) + "</lastmod></url>";
}

function rssBody(html, url) {
  const start = "<!-- blog:title:end -->";
  const end = "<!-- blog:footer:start -->";
  const first = html.indexOf(start);
  const last = html.indexOf(end);
  if (first < 0 || last < first) throw new Error("Missing RSS article body: " + url);

  return html.slice(first + start.length, last)
    // Publication dates stay in RSS while remaining hidden in the article UI.
    .replace(/<span class="guide-published" hidden>([\s\S]*?)<\/span>/g, "$1")
    // The title and footer markers can sit outside different layout wrappers.
    .replace(/<\/?div\b[^>]*>/gi, "")
    .replace(/<(?:a|img)\b[^>]*>/gi, tag =>
      tag.replace(/(\s(?:href|src)\s*=\s*)(["'])(.*?)\2/gi, (_, attribute, quote, value) =>
        attribute + quote + escape(new URL(value.replace(/&amp;/g, "&"), url).href) + quote))
    .replace(/^[\t ]+$/gm, "")
    .trim();
}

const workCases = JSON.parse(await readFile(new URL("work-cases-rss.json", import.meta.url), "utf8"));
function rssFeed(posts, articles, guidePath) {
  const workItems = workCases.map(item => {
    const url = origin + item.path;
    const published = new Date(item.published + "T00:00:00+09:00").toUTCString();
    return [
      "    <item>",
      "      <title>" + escape(item.title) + "</title>",
      "      <link>" + escape(url) + "</link>",
      "      <guid>" + escape(url) + "</guid>",
      "      <pubDate>" + published + "</pubDate>",
      "      <description>" + escape(item.description) + "</description>",
      "    </item>"
    ].join("\n");
  });
  const items = posts.slice(0, 20).map(post => {
    const url = origin + publicPath(post.path);
    const published = new Date(post.published + "T00:00:00+09:00").toUTCString();
    return [
      "    <item>",
      "      <title>" + escape(post.title) + "</title>",
      "      <link>" + escape(url) + "</link>",
      "      <guid>" + escape(url) + "</guid>",
      "      <pubDate>" + published + "</pubDate>",
      "      <description>" + escape(rssBody(articles[post.path], url)) + "</description>",
      "    </item>"
    ].join("\n");
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    "  <channel>",
    "    <title>그레이디랩 (GRaY D. Lab) 제작 가이드·사례</title>",
    "    <link>" + escape(origin + publicPath(guidePath)) + "</link>",
    "    <description>패션 브랜드와 대행사 실무자를 위한 AI 영상 제작 가이드와 공개 제작 사례</description>",
    "    <language>ko</language>",
    ...workItems,
    ...items,
    "  </channel>",
    "</rss>",
    ""
  ].join("\n");
}

export function generateBlog(files, { guidePath, guideModified, posts }) {
  const orderedPosts = [...posts].sort((a, b) => b.published.localeCompare(a.published));
  // Keep the configured order when two posts have the same publication date.
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  if (!datePattern.test(guideModified)) throw new Error("Invalid guide modification date");
  const seen = new Set([guidePath]);
  const output = {};
  for (const post of orderedPosts) {
    if (seen.has(post.path) || !files[post.path]) throw new Error("Invalid or duplicate article: " + post.path);
    if (!datePattern.test(post.published) || (post.modified &&
      (!datePattern.test(post.modified) || post.modified < post.published))) {
      throw new Error("Invalid article dates: " + post.path);
    }
    seen.add(post.path);
    const related = orderedPosts.filter(item => item.path !== post.path && !item.sourceManuscript).slice(0, post.relatedCount ?? 2);
    output[post.path] = publishPost(files[post.path], post, related, guidePath);
  }
  output[guidePath] = updateRegion(files[guidePath], "listing",
    orderedPosts.map(post => "    " + card(post, "h2", true)).join("\n"));
  output["index.html"] = updateRegion(files["index.html"], "latest", [
    '<section id="latest-production-guides" class="home-seo" aria-labelledby="latest-production-guides-title">',
    '  <h2 id="latest-production-guides-title">최신 제작 가이드</h2>',
    '  <div class="grid">',
    ...orderedPosts.filter(post => !post.sourceManuscript).slice(0, 2).map(post => "    " + card(post, "h3")),
    "  </div>",
    "  <p>" + link(guidePath, "제작 가이드 전체 보기") + ' · <a href="https://blog.naver.com/gray_d_lab" target="_blank" rel="noopener">네이버 블로그에서 더 보기 ↗</a></p>',
    "</section>"
  ].join("\n"));
  output["sitemap.xml"] = updateRegion(files["sitemap.xml"], "sitemap", [
    sitemapEntry(guidePath, guideModified),
    ...orderedPosts.map(post => sitemapEntry(post.path, post.modified || post.published))
  ].join("\n"));
  output["rss.xml"] = rssFeed(orderedPosts, output, guidePath);
  // Every page uses the same compiled footer and its shared assets.
  for (const [path, source] of Object.entries(files)) {
    if (!path.endsWith(".html")) continue;
    let page = output[path] ?? source;
    const route = publicPath(path);
    if (route === "/guides" || route.startsWith("/guides/")) {
      page = guideDateUI(page, route === "/guides" ? "guide-index" : "guide-article");
    }
    output[path] = sharedFooter(page);
  }
  return output;
}

// Reject missing or conflicting source-to-canonical redirects before generating files.
export function validateCanonicalRedirects(config, routes) {
  const expected = [["/index.html", "/"], ...Object.entries(routes).map(
    ([file, route]) => ["/" + file.replace(/^\/+/, ""), route]
  )];
  for (const [source, destination] of expected) {
    const rules = (config.redirects ?? []).filter(rule => rule.source === source);
    if (rules.length !== 1 || rules[0].destination !== destination ||
        rules[0].statusCode !== 301 || "permanent" in rules[0]) {
      throw new Error("Expected one HTTP 301 redirect: " + source + " -> " + destination);
    }
  }
}

const root = new URL("../", import.meta.url);
const routing = JSON.parse(await readFile(new URL("vercel.json", root), "utf8"));
validateCanonicalRedirects(routing, publicPaths);
const data = JSON.parse(await readFile(new URL("scripts/blog-posts.json", root), "utf8"));
const paths = [...new Set(["index.html", "sitemap.xml", ...Object.keys(publicPaths), data.guidePath, ...data.posts.map(post => post.path)])];
const files = Object.fromEntries(await Promise.all(paths.map(async path =>
  [path, (await readFile(new URL(path, root), "utf8")).replace(/\r\n/g, "\n")]
)));
try {
  files["rss.xml"] = (await readFile(new URL("rss.xml", root), "utf8")).replace(/\r\n/g, "\n");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const generated = generateBlog(files, data);
for (const [path, content] of Object.entries(generated)) {
  if (content === files[path]) continue;
  if (process.argv.includes("--check")) {
    console.error("Regenerate " + path + " with node scripts/build-blog.mjs");
    process.exitCode = 1;
  } else {
    await writeFile(new URL(path, root), content, "utf8");
  }
}
