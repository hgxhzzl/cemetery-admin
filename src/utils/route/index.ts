import cloneDeep from 'lodash/cloneDeep';

import type { RawRouteItem, RouteItem } from '@/api/model/permissionModel';
import type { LocalizedTitle } from '@/locales';
import { logError } from '@/utils/logger';
import {
  BLANK_LAYOUT,
  EXCEPTION_COMPONENT,
  IFRAME,
  LAYOUT,
  PAGE_NOT_FOUND_ROUTE,
  PARENT_LAYOUT,
} from '@/utils/route/constant';

// 动态从包内引入单个Icon,如果没有网络环境可以使用这种方式 但是会导致产物存在多个chunk
// const iconsPath = import.meta.glob('../../../node_modules/tdesign-icons-vue-next/esm/components/*.js');

// async function getMenuIcon(iconName: string): Promise<string> {
//   const RenderIcon = iconsPath[`../../../node_modules/tdesign-icons-vue-next/esm/components/${iconName}.js`];

//   const Icon = await RenderIcon();
//   return shallowRef(Icon.default);
// }

const LayoutMap = new Map<string, () => Promise<typeof import('*.vue')>>();

LayoutMap.set('LAYOUT', LAYOUT);
LayoutMap.set('BLANK', BLANK_LAYOUT);
LayoutMap.set('IFRAME', IFRAME);

function getField<T = unknown>(source: Record<string, unknown>, keys: string[], defaultValue?: T): T | undefined {
  for (const key of keys) {
    const value = source[key];
    if (value !== undefined && value !== null && value !== '') {
      return value as T;
    }
  }
  return defaultValue;
}

function normalizeTitle(title: unknown, fallback?: string): LocalizedTitle {
  if (title && typeof title === 'object') {
    return title as LocalizedTitle;
  }

  const text = `${title || fallback || ''}`;
  return {
    zh_CN: text,
    en_US: text,
  };
}

function normalizeLocaleTitle(source: Record<string, unknown>, metaSource: Record<string, unknown>, fallback?: string) {
  const zhCn = getField<string>(source, ['zh_CN', 'zhCn'], getField(metaSource, ['zh_CN', 'zhCn']));
  const enUs = getField<string>(source, ['en_US', 'enUs'], getField(metaSource, ['en_US', 'enUs']));

  if (zhCn || enUs) {
    const title = `${fallback || ''}`;
    return {
      zh_CN: zhCn || title,
      en_US: enUs || zhCn || title,
    };
  }

  return normalizeTitle(
    getField(
      metaSource,
      ['title', 'menuTitle', 'label'],
      getField(source, ['title', 'menuTitle', 'menuName', 'label', 'name']),
    ),
    fallback,
  );
}

function normalizeMenuType(menuType: unknown): RouteItem['menuType'] {
  const normalized = `${menuType || ''}`.toLowerCase();

  if (['button', 'btn', 'action', 'operate'].includes(normalized)) {
    return 'button';
  }
  if (['directory', 'catalog', 'dir', 'group'].includes(normalized)) {
    return 'directory';
  }
  return 'menu';
}

function normalizeBoolean(value: unknown, defaultValue = false) {
  if (value === undefined || value === null || value === '') {
    return defaultValue;
  }
  if (typeof value === 'boolean') {
    return value;
  }

  const normalized = `${value}`.toLowerCase();
  return ['1', 'true', 'y', 'yes'].includes(normalized);
}

function normalizeNumber(value: unknown, defaultValue?: number) {
  if (value === undefined || value === null || value === '') {
    return defaultValue;
  }
  const parsed = Number(value);
  return Number.isNaN(parsed) ? defaultValue : parsed;
}

function normalizeUseMenu(value: unknown) {
  if (value === undefined || value === null || value === '') {
    return 1;
  }

  if (typeof value === 'boolean') {
    return value ? 1 : 0;
  }

  const normalized = `${value}`.toLowerCase();
  if (['0', 'false', 'n', 'no', 'hidden', 'disable', 'disabled'].includes(normalized)) {
    return 0;
  }
  return 1;
}

function normalizePath(path: unknown, name: string) {
  const normalizedPath = `${path || ''}`.trim();
  if (normalizedPath) {
    return normalizedPath;
  }
  return name;
}

function normalizeComponent(component: unknown, menuType: RouteItem['menuType']) {
  const normalizedComponent = `${component || ''}`.trim();
  if (normalizedComponent) {
    return normalizedComponent;
  }
  return menuType === 'directory' ? 'LAYOUT' : undefined;
}

function normalizeSingleRoute(source: RawRouteItem): RouteItem {
  const metaSource = (getField<Record<string, unknown>>(source, ['meta', 'metaInfo'], {}) || {}) as Record<
    string,
    unknown
  >;
  const idMenu = `${getField(source, ['idMenu', 'menuId', 'id', 'menuCode'], '') || ''}`;
  const parentIdMenu = `${getField(source, ['parentIdMenu', 'parentMenuId', 'parentId', 'parent_id', 'pid'], '') || ''}`;
  const name = `${getField(source, ['name', 'routeName', 'routerName', 'menuNameEn', 'menuCode'], '') || idMenu || 'UnnamedMenu'}`;
  const menuType = normalizeMenuType(
    getField(source, ['menuType', 'type', 'menuKind'], getField(metaSource, ['menuType'])),
  );
  const path = normalizePath(getField(source, ['path', 'routePath', 'routerPath', 'url', 'routeUrl']), name);
  const permissionKey = getField<string>(
    source,
    ['permissionKey', 'permKey', 'permissionCode', 'actionKey'],
    getField(metaSource, ['permissionKey']),
  );
  const normalizedMeta = {
    ...metaSource,
    idMenu: idMenu || undefined,
    parentIdMenu: parentIdMenu || undefined,
    menuType,
    useMenu: normalizeUseMenu(
      getField(source, ['useMenu', 'visible', 'showMenu', 'isShow'], getField(metaSource, ['useMenu'])),
    ),
    permissionKey,
    title: normalizeLocaleTitle(source, metaSource, name),
    icon: getField(metaSource, ['icon', 'iconName'], getField(source, ['icon', 'iconName'])),
    orderNo: normalizeNumber(
      getField(source, ['orderNo', 'sort', 'sortNo', 'orderNum'], getField(metaSource, ['orderNo'])),
      0,
    ),
    hidden: normalizeBoolean(getField(source, ['hidden', 'hideMenu'], getField(metaSource, ['hidden'])), false),
    hiddenBreadcrumb: normalizeBoolean(
      getField(source, ['hiddenBreadcrumb', 'hideBreadcrumb'], getField(metaSource, ['hiddenBreadcrumb'])),
      false,
    ),
    single: normalizeBoolean(getField(source, ['single'], getField(metaSource, ['single'])), false),
    // 默认 true：数据库菜单通常无 keepAlive 字段，按 starter 语义默认保活（显式 0/false 才禁用），
    // 否则 meta.keepAlive 归一化为 false 会同时导致多标签Tab不显示（isAlive=false 被过滤）
    keepAlive: normalizeBoolean(getField(source, ['keepAlive', 'cache'], getField(metaSource, ['keepAlive'])), true),
    frameSrc: getField<string>(source, ['frameSrc', 'iframeSrc', 'linkUrl'], getField(metaSource, ['frameSrc'])),
    frameBlank: normalizeBoolean(
      getField(source, ['frameBlank', 'openBlank'], getField(metaSource, ['frameBlank'])),
      false,
    ),
    expanded: normalizeBoolean(getField(source, ['expanded'], getField(metaSource, ['expanded'])), false),
    region: getField<string>(
      source,
      ['region', 'regionName', 'area', 'areaName'],
      getField<string>(metaSource, ['region']),
    ),
  };

  const childSource = getField<RawRouteItem[]>(source, ['children', 'childList', 'subMenus', 'menuChildren'], []);

  return {
    idMenu: idMenu || undefined,
    parentIdMenu: parentIdMenu || undefined,
    menuLevel: normalizeNumber(getField(source, ['menuLevel', 'level', 'depth']), undefined),
    menuType,
    useMenu: normalizedMeta.useMenu,
    permissionKey,
    path,
    name,
    component: normalizeComponent(
      getField(
        source,
        ['component', 'componentPath', 'viewPath', 'pagePath', 'componentName'],
        getField(metaSource, ['component']),
      ),
      menuType,
    ),
    redirect:
      `${getField(source, ['redirect', 'redirectPath', 'redirectUrl'], getField(metaSource, ['redirect'])) || ''}` ||
      undefined,
    meta: normalizedMeta,
    children: childSource?.map((child) => normalizeSingleRoute(child)),
  };
}

export function normalizeBackendMenuList(routeList: Array<RouteItem | RawRouteItem>): RouteItem[] {
  return routeList.map((item) => normalizeSingleRoute(item as RawRouteItem));
}

function sortRoutesByOrder(routes: RouteItem[]) {
  routes.sort((left, right) => (left.meta?.orderNo || 0) - (right.meta?.orderNo || 0));
  routes.forEach((route) => {
    if (route.children?.length) {
      sortRoutesByOrder(route.children);
    }
  });
  return routes;
}

function filterRouteNodes(routes: RouteItem[]): RouteItem[] {
  return routes
    .filter((route) => route.menuType !== 'button' && route.useMenu !== 0)
    .map((route) => ({
      ...route,
      meta: {
        ...route.meta,
        idMenu: route.idMenu,
        parentIdMenu: route.parentIdMenu,
        menuType: route.menuType,
        useMenu: route.useMenu,
      },
      children: route.children ? filterRouteNodes(route.children) : undefined,
    }));
}

function buildRouteTree(routeList: RouteItem[]): RouteItem[] {
  const routeMap = new Map<string, RouteItem>();
  const roots: RouteItem[] = [];

  routeList.forEach((route) => {
    if (route.idMenu) {
      routeMap.set(route.idMenu, {
        ...route,
        meta: {
          ...route.meta,
          idMenu: route.idMenu,
          parentIdMenu: route.parentIdMenu,
          menuType: route.menuType,
          useMenu: route.useMenu,
        },
        children: [],
      });
    }
  });

  routeList.forEach((route) => {
    const current = route.idMenu ? routeMap.get(route.idMenu) : { ...route, children: route.children || [] };
    if (!current || current.menuType === 'button' || current.useMenu === 0) {
      return;
    }

    const parentIdMenu = current.parentIdMenu;
    if (parentIdMenu && parentIdMenu !== '0' && routeMap.has(parentIdMenu)) {
      const parent = routeMap.get(parentIdMenu);
      if (parent && parent.menuType !== 'button' && parent.useMenu !== 0) {
        parent.children = parent.children || [];
        parent.children.push(current);
        return;
      }
    }

    roots.push(current);
  });

  return roots;
}

function normalizeMenuRoutes(routeList: RouteItem[]): RouteItem[] {
  const sourceRoutes = cloneDeep(routeList);
  const hasTreeShape = sourceRoutes.some((route) => route.children?.length);
  const hasFlatHierarchy = sourceRoutes.some((route) => route.parentIdMenu && route.parentIdMenu !== '0');

  const normalizedRoutes =
    hasTreeShape || !hasFlatHierarchy ? filterRouteNodes(sourceRoutes) : buildRouteTree(sourceRoutes);

  return sortRoutesByOrder(normalizedRoutes);
}

// 动态引入路由组件：业务页面目录静态收集（result/404、result/500 由 constant.ts 显式引用，不受此 glob 影响）
// 注意：glob 模式必须内联为字面量，rolldown 无法跨变量分析 import.meta.glob 的模式
// 注：20261021 三轮下线三个登记页目录（sale/buried/contacts，由 gravePlotBusiness 承接），20261023 下线预定页目录（reserve，同样由 gravePlotBusiness 承接），
// 20261203 下线管理费收款页目录（adminfee，新增/修改/删除入口已迁入 gravePlotBusiness 的「管理期」入口，取数仍走 adminfeeQuery 查询页与 adminfee-query 接口），均已同步从下方白名单移除；
// 菜单驱动路由只从本表取组件，存量库未执行下线 SQL 时会回落成空白页，因此发布前须先跑 README 的迁移 SQL。
// 20261213 新增 feeNotice(欠费短信提醒)、smsConfig(短信提醒设置)两个菜单页目录。
const dynamicViewsModules: Record<string, () => Promise<Recordable>> = {
  ...import.meta.glob<Recordable>(
    '../../pages/{account,adminfeeQuery,buriedQuery,cardColor,contactsQuery,contract,feeNotice,gravePlotBusiness,home,login,managementPeriod,operator,park,receiptConfig,room,roomQuery,saleQuery,smsConfig,taginfo,transferOut,transferOutQuery}/**/*.vue',
  ),
};

// ============================================================
// 白名单一致性守卫：上方字面量 glob 与 src/pages 真实目录会漂移——新增页面忘记登记时，
// dynamicImport 只能 console.warn 并回落异常页，表现为“菜单能点、页面空白”的静默失败。
// 这里用第二条通配 glob 只取键名做比对（非 eager，不产生额外预加载 chunk），
// 开发环境直接抛错拦住，生产环境记错误日志避影响首屏 20261003 新增
// 注：result 目录为二级结构（result/404/index.vue）不会被 `*/index.vue` 命中，
// 其异常页由 utils/route/constant.ts 显式引用，无需登记也无需豁免名单 20261003 新增
// ============================================================
const pageEntryModules = import.meta.glob<Recordable>('../../pages/*/index.vue');

// 从 glob 键名（形如 ../../pages/room/index.vue）取出页面目录名
function pageDirOfModulePath(modulePath: string): string {
  const pagesIndex = modulePath.lastIndexOf('/pages/');
  return pagesIndex === -1 ? '' : modulePath.slice(pagesIndex + '/pages/'.length).split('/')[0];
}

const registeredPageDirs = new Set(Object.keys(dynamicViewsModules).map(pageDirOfModulePath));
const actualPageDirs = new Set(Object.keys(pageEntryModules).map(pageDirOfModulePath));
const unregisteredPageDirs = [...actualPageDirs].filter((dir) => !registeredPageDirs.has(dir));

if (unregisteredPageDirs.length > 0) {
  const guardHint = `[route] 页面目录未登记进动态路由 glob 白名单，请补入 src/utils/route/index.ts: ${unregisteredPageDirs.join(', ')}`;
  if (import.meta.env.DEV) {
    throw new Error(guardHint);
  }
  logError(guardHint);
}

function asyncImportRoute(routes: RouteItem[] | undefined) {
  if (!routes) return;

  routes.forEach(async (item) => {
    const { component, name } = item;
    const { children } = item;

    if (component) {
      const layoutFound = LayoutMap.get(component.toUpperCase());
      if (layoutFound) {
        item.component = layoutFound;
      } else {
        item.component = dynamicImport(dynamicViewsModules, component);
      }
    } else if (name && (!children || children.length === 0)) {
      // 仅无子路由的具名节点兜底空渲染；中间层级（如区域二级菜单）不挂组件：
      // RouterView 会跳过无 components 的 matched 记录，叶子页面直接在内容区 router-view 渲染，
      // keep-alive 仍按页面组件名缓存，避免空组件截断三级页面渲染 20260923 修改,
      item.component = PARENT_LAYOUT();
    }

    // 动态从包内引入单个Icon,如果没有网络环境可以使用这种方式 但是会导致产物存在多个chunk
    // if (item.meta.icon) item.meta.icon = await getMenuIcon(item.meta.icon);

    children && asyncImportRoute(children);
  });
}

function dynamicImport(dynamicViewsModules: Record<string, () => Promise<Recordable>>, component: string) {
  const keys = Object.keys(dynamicViewsModules);
  const matchKeys = keys.filter((key) => {
    const k = key.replace('../../pages', '');
    const startFlag = component.startsWith('/');
    const endFlag = component.endsWith('.vue') || component.endsWith('.tsx');
    const startIndex = startFlag ? 0 : 1;
    const lastIndex = endFlag ? k.length : k.lastIndexOf('.');
    return k.substring(startIndex, lastIndex) === component;
  });
  if (matchKeys?.length === 1) {
    const matchKey = matchKeys[0];
    return dynamicViewsModules[matchKey];
  }
  if (matchKeys?.length > 1) {
    throw new Error(
      'Please do not create `.vue` and `.TSX` files with the same file name in the same hierarchical directory under the views folder. This will cause dynamic introduction failure',
    );
  } else {
    console.warn(`Can't find ${component} in pages folder`);
  }
  return EXCEPTION_COMPONENT;
}

// 将背景对象变成路由对象
export function transformObjectToRoute<T = RouteItem>(routeList: RouteItem[]): T[] {
  const normalizedRoutes = normalizeMenuRoutes(routeList);

  // 同步 for...of 替代 forEach(async)：async 回调里的 throw 落在被 forEach 丢弃的 Promise 中，
  // 不会冒泡到 permission.ts 的 catch，component 为空的坏菜单会被静默注册成空白页（审查修复 20261020）
  for (const route of normalizedRoutes) {
    const component = route.component as string;

    if (component) {
      if (component.toUpperCase() === 'LAYOUT') {
        route.component = LayoutMap.get(component.toUpperCase());
      } else {
        route.children = [cloneDeep(route)];
        route.component = LAYOUT;
        route.name = `${route.name}Parent`;
        route.path = '';
        route.meta = route.meta || {};
      }
    } else {
      throw new Error('component is undefined');
    }

    route.children && asyncImportRoute(route.children);

    // 动态从包内引入单个Icon,如果没有网络环境可以使用这种方式 但是会导致产物存在多个chunk
    // if (route.meta.icon)
    // route.meta.icon = await getMenuIcon(route.meta.icon);
  }

  return [PAGE_NOT_FOUND_ROUTE, ...normalizedRoutes] as unknown as T[];
}
