import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const projects = [
  {
    repo: 'pkc918/Rawer', title: 'Rawer',
    description: ['支持 RAW 的 AI 修图', '工具，逐步解释每项调整'],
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
  {
    repo: 'vueuse/vueuse', title: 'VueUse',
    description: ['Vue 组合式函数库，', '涵盖传感器和状态管理'],
  },
  {
    repo: 'vitejs/devtools', title: 'Vite DevTools',
    description: ['为 Vite 生态构建', '开发者工具的框架'],
  },
  {
    repo: 'ikun-svelte/ikun-ui', title: 'Ikun UI', lightTile: true,
    description: ['Svelte 组件库，', '用 UnoCSS 构建样式'],
  },
  {
    repo: 'Alfred-Skyblue/vue-draggable-plus', title: 'vue-draggable-plus',
    description: ['拖拽排序组件，', '兼容 Vue 2 和 Vue 3'],
  },
]

function renderIcon(repo, lightTile) {
  const [owner, name] = repo.split('/')
  const logo = new URL(`./logos/${name}.png`, import.meta.url)
  const organization = new URL(`./logos/${owner}.avatar.png`, import.meta.url)
  const source = [logo, organization].find(existsSync)
  const image = source
    ? `data:image/png;base64,${readFileSync(source).toString('base64')}`
    : readFileSync(new URL('../buttons/me.svg', import.meta.url), 'utf8').match(/data:image\/[^"]+/)?.[0]
  if (!image) throw new Error(`Missing profile avatar for ${repo}`)
  if (source !== logo) {
    return `<clipPath id="avatar"><circle cx="15" cy="15" r="15"/></clipPath>
    <image width="30" height="30" clip-path="url(#avatar)" href="${image}"/>`
  }
  if (lightTile) {
    return `<rect width="30" height="30" rx="8" fill="#f6f8fa"/>
    <image x="2" y="2" width="26" height="26" href="${image}"/>`
  }
  return `<image width="30" height="30" href="${image}"/>`
}

function renderCard({ title, repo, lightTile, description }, stars) {
  const summary = description.join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="112" lang="zh-CN">
  <title>${title} · ${stars} stars — ${summary}</title>
  <style>
    svg { --bg: #fff; --border: #c9d1d9; --text: #1f2328; --muted: #485563; }
    @media (prefers-color-scheme: dark) {
      svg { --bg: #111820; --border: #3d4854; --text: #f0f6fc; --muted: #b8c3cf; }
    }
    text { font: 14px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; fill: var(--muted); }
    .frame { width: calc(100% - 11px); }
    .icon { transform: translate(20px, 19px); }
    .name { font-size: 17px; font-weight: 650; fill: var(--text); transform: translate(60px, 40px); }
    .stars { transform: translate(calc(100% - 21px), 34px); }
    .stars text { font: 600 13px ui-monospace, Menlo, Consolas, monospace; }
    .rule { transform: translate(-21px, 60px); }
    .wrapped { display: none; }
    @media (max-width: 339px) {
      .icon { transform: translate(16px, 13px) scale(.9); }
      .name { font-size: 15px; transform: translate(49px, 32px); }
      .stars { transform: translate(calc(100% - 14px), 27px) scale(.92); }
      .rule { transform: translate(-21px, 48px); }
      .single { display: none; }
      .wrapped { display: inline; transform: translate(16px, 71px); }
    }
    @media (max-width: 279px) {
      .icon { transform: translate(13px, 10px) scale(.72); }
      .name { font-size: clamp(10px, 8vw, 14px); transform: translate(14px, 49px); }
      .stars { transform: translate(calc(100% - 14px), 21px) scale(.92); }
      .rule { transform: translate(-21px, 57px); }
      .wrapped { transform: translate(14px, 77px); }
      .wrapped text { font-size: clamp(9px, 7.5vw, 12px); }
    }
  </style>
  <rect class="frame" x="5.5" y="5.5" height="101" rx="14" fill="var(--bg)" stroke="var(--border)"/>
  <g class="icon">
    ${renderIcon(repo, lightTile)}
  </g>
  <text class="name">${title}</text>
  <g class="stars">
    <path d="M0-7 2.2-2.5 7-1.8 3.5 1.5 4.3 6.5 0 4.2-4.3 6.5-3.5 1.5-7-1.8-2.2-2.5Z" transform="translate(-${14 + stars.length * 8} 0)" fill="#e9ac25" stroke="#cc9017" stroke-linejoin="round"/>
    <text y="4.5" text-anchor="end">${stars}</text>
  </g>
  <line class="rule" x1="42" x2="100%" stroke="var(--border)" stroke-dasharray="4 4"/>
  <text class="single" x="21" y="88">${summary}</text>
  <g class="wrapped">
    <text>${description[0]}</text>
    <text y="18">${description[1]}</text>
  </g>
</svg>
`
}

const fields = projects.map(({ repo }, index) => {
  const [owner, name] = repo.split('/')
  return `repo${index}: repository(owner: "${owner}", name: "${name}") { stargazerCount }`
})
const response = execFileSync('gh', ['api', 'graphql', '-f', `query={${fields.join('\n')}}`])
const { data } = JSON.parse(response)
const counts = projects.map((project, index) => data[`repo${index}`]?.stargazerCount)
if (!counts.every(Number.isSafeInteger)) throw new Error('Missing GitHub star counts')

projects.forEach((project, index) => {
  const filename = project.repo.split('/')[1]
  const stars = counts[index].toLocaleString('en-US')
  writeFileSync(new URL(`../cards/${filename}.svg`, import.meta.url), renderCard(project, stars))
})
