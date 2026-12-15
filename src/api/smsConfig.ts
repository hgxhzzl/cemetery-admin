import { request } from '@/utils/request';

const Api = {
  queryConfig: '/smsConfig-query/query',
  saveConfig: '/smsConfig-save/save',
  testSend: '/smsConfig-test/test',
  resetReportToken: '/smsConfig-resetToken/reset',
};

// 短信提醒设置（20261213 新增）：平台库 sms_config 单行配置
// AK Secret 永不出后端：secretMask 只是掩码，用于输入框 placeholder，页面永远不回填真实密钥
export interface SmsConfigModel {
  // 0/1，页面转 boolean 后绑开关
  enabled: number;
  provider: string;
  accessKeyId: string;
  secretMask: string;
  // 解密失败原因（主密钥变更/密文损坏时非空），页面必须显示出来，否则“保存成功却发不出去”
  secretError: string;
  signName: string;
  // 到期前 / 到期后两套模板 ID
  templateBefore: string;
  templateAfter: string;
  contactPhone: string;
  dailyMax: number;
  unitPrice: number;
  sendWindowStart: string;
  sendWindowEnd: string;
  minIntervalHours: number;
  retryMax: number;
  // 欠费提醒的窗口天数（20261214 新增）：原先后端写死 30 天，现由园方在「发送控制」段自行调整
  noticeBeforeDays: number;
  noticeAfterDays: number;
  reportToken: string;
  // 完整回执地址：园方拿去粘贴到阿里云控制台，不手拼不抄错
  reportUrl: string;
  // 派生项：channelReady=演练模式或必填项齐全；reportReady=非演练且通道就绪且有 Token
  channelReady: boolean;
  // 按轮次就绪（20261214 新增）：两条模板各自判断，缺「到期后」模板不再拦住「到期前」开通
  beforeReady: boolean;
  afterReady: boolean;
  reportReady: boolean;
  dryRun: boolean;
  // 缺项字段名（enabled/accessKeyId/... 英文键），页面按缺项提示
  missing: string[];
  operator: string;
  modifyDate: string;
  // 整机固定项：只读回显，页面不提供编辑入口
  endpoint: string;
  reportTimeoutHours: number;
}

// 保存入参：accessKeySecret 传空串表示“不修改”，后端 SQL 层用原密文兜住
export interface SmsConfigSaveParams {
  enabled: boolean;
  accessKeyId: string;
  accessKeySecret: string;
  signName: string;
  templateBefore: string;
  templateAfter: string;
  contactPhone: string;
  dailyMax: number;
  unitPrice: number;
  sendWindowStart: string;
  sendWindowEnd: string;
  minIntervalHours: number;
  retryMax: number;
  noticeBeforeDays: number;
  noticeAfterDays: number;
}

// 测试发送入参：附带表单当前值（不落库），整机项（演练/超时/终点）一律以服务端为准
export interface SmsTestParams {
  phone: string;
  // 用哪套模板测试：到期前 / 到期后
  templateType: 'before30' | 'after30';
  accessKeyId: string;
  accessKeySecret: string;
  signName: string;
  templateBefore: string;
  templateAfter: string;
  contactPhone: string;
}

// 测试发送结果：uncertain 表示超时/无响应，短信可能已经发出，绝不能当失败重试
export interface SmsTestResult {
  status: 'ok' | 'uncertain';
  msgId?: string;
  dryRun?: boolean;
  reason?: string;
}

export interface SmsReportTokenResult {
  reportToken: string;
  reportUrl: string;
}

// 读取当前生效配置（表值 → env 种子 → 默认值）20261213 新增
export function getSmsConfig() {
  return request.get<SmsConfigModel>({
    url: Api.queryConfig,
  });
}

// 保存配置：enabled=1 时后端会校验必填项，缺项直接 400 并回字段名 20261213 新增
export function saveSmsConfig(data: SmsConfigSaveParams) {
  return request.post({
    url: Api.saveConfig,
    data,
  });
}

// 用表单当前值真发一条测试短信（1 分钟 1 次，计入限流）20261213 新增
export function testSmsConfig(data: SmsTestParams) {
  return request.post<SmsTestResult>({
    url: Api.testSend,
    data,
  });
}

// 重置回执 Token：旧地址立即失效，必须同步去服务商控制台换成新地址 20261213 新增
export function resetSmsReportToken() {
  return request.post<SmsReportTokenResult>({
    url: Api.resetReportToken,
  });
}
