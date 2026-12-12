/** Parallel workstreams. Status columns distinguish known work from future direction. */
export const roadmap = [
  {
    title: 'MC服务器运营',
    href: '/minecraft/',
    label: '查看服务器',
    delivered: '新世界服务器于 2023 年 6 月 21 日开服，建立了玩家社区。',
    ongoing: '维护生存世界，整理服务器玩法说明与入服指引。',
    next: '根据玩家反馈改善新人引导，结合实际运行数据逐项优化体验。',
  },
  {
    title: '插件与技术文档',
    href: '/plugins/',
    label: '查看插件',
    delivered: 'NWNDungeon 与 TheGhost 已开源，提供安装、配置和使用说明。',
    ongoing: '维护插件、核对兼容性，持续整理版本差异和公开技术文档。',
    next: '补充常见部署场景的配置样例与排错说明。',
  },
  {
    title: 'NWBBS 安全团队',
    href: '/security/',
    label: '了解安全团队',
    delivered: '完成首份安全通报的脱敏公开稿。',
    ongoing: '维护自有项目安全，整理授权审查、修复验证和事件响应的协作方式。',
    next: '完善私下报告和复核流程，沉淀可公开的防护经验。',
  },
] as const;
