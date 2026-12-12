/** Public notice data. Facts and status are attributed to the dated, redacted notice. */
export interface Advisory {
  slug: string;
  title: string;
  headingParts?: readonly string[];
  status: string;
  publisher: string;
  publicationDate: string;
  affectedSite: string;
  abstract: string;
  confirmedScope: string;
  impactBoundary: string;
  userAction: string;
  timeline: readonly { date: string; text: string }[];
  response: readonly { label: string; text: string }[];
  updates: readonly { label: string; text: string; file?: string; date?: { value: string; display: string } }[];
}

export const securityReports: readonly Advisory[] = [
  {
    slug: 'yxzx-online-2026-12-13',
    title: '关于 yxzx.online 安全事件的公开说明',
    headingParts: ['关于 ', 'yxzx.online ', '安全事件的', '公开说明'],
    status: '主要处置完成 · 日志核查继续',
    publisher: 'nwbbs.cn 安全团队',
    publicationDate: '2026-12-13',
    affectedSite: 'yxzx.online（AIF / JSSYXZX Forum）',
    abstract: 'nwbbs.cn 安全团队在论坛后端改进与安全加固过程中发现一处涉及开发者后台账号的配置问题。按 12 月 13 日公告，主要处置已经完成，访问日志核查仍在继续。',
    confirmedScope: '相关配置可能影响后台管理权限，并使部分用户注册资料受到影响。本次问题不涉及用户密码明文。',
    impactBoundary: '现有日志排查尚未发现用户账号被异常登录或用户数据被公开的证据。这不是对全部影响的最终结论。',
    userAction: '如果你在论坛和其他网站使用同一密码，请立即修改其他网站的密码。警惕索要密码、验证码或邀请码的消息；如发现异常，可通过论坛「开发者信箱」或 nwbbs.cn 官方渠道反馈。',
    timeline: [
      { date: '2026-12-12', text: '后端改进中发现异常配置，随即开展验证。' },
      { date: '2026-12-12', text: '确认问题影响范围，启动应急响应与凭据处置。' },
      { date: '2026-12-13', text: '完成主要处置措施并发布公开说明，访问日志核查仍在继续。' },
    ],
    response: [
      { label: '已经采取', text: '公告称已重置相关开发者账号凭据、终止相关会话，收敛后台授权并复核管理权限，同时补强敏感操作审计和密码存储保护。' },
      { label: '正在推进', text: '进一步加强后台登录保护，包括登录限流、失败验证和管理账号多因素认证（MFA）。' },
      { label: '继续核查', text: '核查访问日志和用户资料访问情况，并根据结果评估是否需要进一步通知。' },
    ],
    updates: [{
      label: '公开说明',
      text: '脱敏正本包含事件经过、影响范围、处置措施、用户建议和后续计划。公告以发布时掌握的信息为准。',
      file: '/docs/reports/PUBLIC-2026-12-13_Security_Notice.pdf',
      date: { value: '2026-12-13', display: '2026-12-13' },
    }],
  },
];

export const advisoryPath = (entry: Advisory) => '/security/advisories/' + entry.slug + '/';
