import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

const projects = [
  {
    repo: 'pkc918/Rawer', title: 'Rawer',
    description: ['会修图，', '也会教你修图的 Agent'],
  },
  {
    repo: 'pkc918/XTab', title: 'XTab',
    description: ['新标签页聚合搜索、', 'RSS 与 GitHub 动态'],
  },
  {
    repo: 'pkc918/mpc-plus', title: 'mpc-plus',
    description: ['小程序上传 CLI，', '支持多平台和多环境'],
  },
  {
    repo: 'pkc918/DevPilot', title: 'DevPilot',
    description: ['跨平台端口监控，', '定位并关闭本地服务'],
  },
  { repo: 'vueuse/vueuse', title: 'VueUse' },
  { repo: 'vitejs/devtools', title: 'Vite DevTools' },
  { repo: 'ikun-svelte/ikun-ui', title: 'Ikun UI' },
  { repo: 'Alfred-Skyblue/vue-draggable-plus', title: 'vue-draggable-plus' },
]

async function fetchAvatar(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) })
  const type = response.headers.get('content-type')?.split(';')[0]
  if (!response.ok || !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(type)) {
    throw new Error(`Invalid GitHub avatar: ${url} (${response.status}, ${type})`)
  }
  const bytes = Buffer.from(await response.arrayBuffer())
  if (!bytes.length) throw new Error(`Empty GitHub avatar: ${url}`)
  return `data:${type};base64,${bytes.toString('base64')}`
}

function escapeMarkup(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

function renderDescription(description, summary) {
  if (description) {
    return `<text class="single" x="18" y="72">${summary}</text>
  <g class="wrapped">
    <text>${escapeMarkup(description[0])}</text>
    <text y="16">${escapeMarkup(description[1])}</text>
  </g>`
  }
  return `<style>
    .summary { display: flex; align-items: center; box-sizing: border-box; height: 100%; padding: 48px 18px 5px;
      color: var(--muted); font: var(--body-size)/15px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; letter-spacing: -.15px; }
    .summary span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2;
      overflow: hidden; overflow-wrap: anywhere; }
    @media (max-width: 329px) { .summary { padding: 39px 16px 5px; } }
    @media (max-width: 279px) {
      .summary { padding: 48px 14px 5px; line-height: 12px; }
      .summary span { -webkit-line-clamp: 3; }
    }
    @media (max-width: 159px) { .summary { padding-inline: 10px; letter-spacing: -.2px; } }
  </style>
  <foreignObject width="100%" height="100%">
    <div xmlns="http://www.w3.org/1999/xhtml" class="summary"><span>${summary}</span></div>
  </foreignObject>`
}

function renderCard({ title, description }, stars, avatar, summary) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="92" lang="${description ? 'zh-CN' : 'en'}">
  <title>${title} · ${stars} stars — ${summary}</title>
  <style>
    svg { --bg: #fff; --border: #c9d1d9; --muted: #485563; --body-size: ${description ? '13px' : 'clamp(11px, 2.7vw, 13px)'}; }
    @media (prefers-color-scheme: dark) {
      svg { --bg: #111820; --border: #3d4854; --muted: #b8c3cf; }
    }
    text { font: var(--body-size) -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; fill: var(--muted); }
    .frame { width: calc(100% - 11px); }
    .icon { transform: translate(18px, 15px); }
    .name { font-weight: bold; transform: translate(50px, 31.5px); }
    .stars { transform: translate(calc(100% - 18px), 27px); }
    .stars text { font: 600 12px ui-monospace, Menlo, Consolas, monospace; }
    .rule { transform: translate(-18px, 48px); }
    .wrapped { display: none; }
    @media (max-width: 329px) {
      .icon { transform: translate(16px, 11px) scale(.92); }
      .name { transform: translate(45px, 26.5px); }
      .stars { transform: translate(calc(100% - 16px), 22px); }
      .rule { transform: translate(-18px, 39px); }
      .single { display: none; }
      .wrapped { display: inline; transform: translate(16px, 59px); }
    }
    @media (max-width: 279px) {
      svg { --body-size: clamp(9px, ${description ? '7.5vw' : '6.2vw'}, 12px); }
      .icon { transform: translate(14px, 10px) scale(.75); }
      .name { transform: translate(14px, 42px); }
      .stars { transform: translate(calc(100% - 14px), 19px) scale(.92); }
      .rule { transform: translate(-18px, 48px); }
      .wrapped { transform: translate(14px, 63px); }
    }
  </style>
  <rect class="frame" x="5.5" y="5.5" height="81" rx="14" fill="var(--bg)" stroke="var(--border)"/>
  <g class="icon">
    <clipPath id="avatar"><circle cx="12" cy="12" r="12"/></clipPath>
    <image width="24" height="24" clip-path="url(#avatar)" href="${avatar}"/>
  </g>
  <text class="name">${title}</text>
  <g class="stars">
    <path d="M0-7 2.2-2.5 7-1.8 3.5 1.5 4.3 6.5 0 4.2-4.3 6.5-3.5 1.5-7-1.8-2.2-2.5Z" transform="translate(-${12 + stars.length * 7.25} 0) scale(.86)" fill="#e9ac25" stroke="#cc9017" stroke-linejoin="round"/>
    <text y="4" text-anchor="end">${stars}</text>
  </g>
  <line class="rule" x1="36" x2="100%" stroke="var(--border)" stroke-dasharray="4 4"/>
  ${renderDescription(description, summary)}
</svg>
`
}

const fields = projects.map(({ repo }, index) => {
  const [owner, name] = repo.split('/')
  return `repo${index}: repository(owner: "${owner}", name: "${name}") { description stargazerCount owner { avatarUrl(size: 64) } }`
})
const response = execFileSync('gh', ['api', 'graphql', '-f', `query={${fields.join('\n')}}`])
const { data } = JSON.parse(response)
const avatars = new Map()
const cards = await Promise.all(projects.map(async (project, index) => {
  const repository = data[`repo${index}`]
  const url = repository?.owner?.avatarUrl
  if (!url || !Number.isSafeInteger(repository.stargazerCount)) {
    throw new Error(`Missing GitHub data for ${project.repo}`)
  }
  if (!avatars.has(url)) avatars.set(url, fetchAvatar(url))
  const summary = escapeMarkup(project.description?.join('') ?? repository.description?.trim() ?? '')
  const svg = renderCard(project, repository.stargazerCount.toLocaleString('en-US'), await avatars.get(url), summary)
  return { svg, summary }
}))

const altTexts = new Map()
projects.forEach((project, index) => {
  const filename = project.repo.split('/')[1]
  const { svg, summary } = cards[index]
  writeFileSync(new URL(`../cards/${filename}.svg`, import.meta.url), svg)
  if (!project.description) altTexts.set(filename, summary ? `${project.title} — ${summary}` : project.title)
})

const readmePath = new URL('../README.md', import.meta.url)
const readme = readFileSync(readmePath, 'utf8')
const updated = readme.replace(/(<img src="\.\/cards\/([^"]+)\.svg"[^>]*alt=")[^"]*"/g,
  (tag, prefix, filename) => altTexts.has(filename) ? `${prefix}${altTexts.get(filename)}"` : tag)
if (updated !== readme) writeFileSync(readmePath, updated)
