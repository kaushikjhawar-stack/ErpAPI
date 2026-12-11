export const MENU_CONFIG = [
  {
    id: 'master',
    label: 'Master',
    path: '/master',
    subModules: [
      {
        id: 'product-material-setup',
        slug: 'product-material-setup',
        label: 'Product & Material Setup',
        path: '/master/product-material-setup',
        children: [
          { id: 'group', slug: 'group', label: 'Group', path: '/master/product-material-setup/group' },
          { id: 'range', slug: 'range', label: 'Range', path: '/master/product-material-setup/range' },
          { id: 'category', slug: 'category', label: 'Category', path: '/master/product-material-setup/category' },
          { id: 'materials', slug: 'materials', label: 'Materials', path: '/master/product-material-setup/materials' },
          { id: 'colors', slug: 'colors', label: 'Colors', path: '/master/product-material-setup/colors' },
          { id: 'style', slug: 'style', label: 'Style', path: '/master/product-material-setup/style' },
        ],
      },
      {
        id: 'organization-parties-workforce',
        slug: 'organization-parties-workforce',
        label: 'Organization, Parties & Workforce',
        path: '/master/organization-parties-workforce',
        children: [
          { id: 'division', slug: 'division', label: 'Division', path: '/master/organization-parties-workforce/division' },
          { id: 'buyer', slug: 'buyer', label: 'Buyer', path: '/master/organization-parties-workforce/buyer' },
          { id: 'supplier', slug: 'supplier', label: 'Supplier', path: '/master/organization-parties-workforce/supplier' },
          { id: 'contractor', slug: 'contractor', label: 'Contractor', path: '/master/organization-parties-workforce/contractor' },
          { id: 'labour', slug: 'labour', label: 'Labour (C/S/F)', path: '/master/organization-parties-workforce/labour' },
          {
            id: 'machine-other-operators',
            slug: 'machine-other-operators',
            label: 'Machine & Other Operators',
            path: '/master/organization-parties-workforce/machine-other-operators',
          },
        ],
      },
      {
        id: 'location-commercial-tax',
        slug: 'location-commercial-tax',
        label: 'Location, Commercial & Tax',
        path: '/master/location-commercial-tax',
        children: [
          { id: 'location', slug: 'location', label: 'Location', path: '/master/location-commercial-tax/location' },
          { id: 'currencies', slug: 'currencies', label: 'Currencies', path: '/master/location-commercial-tax/currencies' },
          { id: 'tax', slug: 'tax', label: 'Tax', path: '/master/location-commercial-tax/tax' },
        ],
      },
    ],
  },
  {
    id: 'transaction',
    label: 'Transaction',
    path: '/transaction',
    subModules: [],
  },
  {
    id: 'reports',
    label: 'Reports',
    path: '/reports',
    subModules: [],
  },
  {
    id: 'utilities',
    label: 'Utilities',
    path: '/utilities',
    subModules: [],
  },
  {
    id: 'dashboard',
    label: 'Analytical Dashboard',
    path: '/dashboard',
    subModules: [],
  },
];

export function getMainModuleByPathname(pathname) {
  return (
    MENU_CONFIG.find(
      (mod) => pathname === mod.path || pathname.startsWith(`${mod.path}/`)
    ) ||
    MENU_CONFIG.find((mod) => mod.id === 'dashboard') ||
    MENU_CONFIG[0]
  );
}

export function getFirstSubModule(mainModuleId) {
  const mainModule = MENU_CONFIG.find((mod) => mod.id === mainModuleId);
  if (!mainModule || !Array.isArray(mainModule.subModules) || mainModule.subModules.length === 0) {
    return null;
  }
  return mainModule.subModules[0];
}

export function getDefaultMainModulePath(mainModule) {
  if (mainModule?.subModules && mainModule.subModules.length > 0) {
    return mainModule.subModules[0].path;
  }
  return mainModule?.path || '/dashboard';
}

export function getMasterSubModule(subModuleSlug) {
  const master = MENU_CONFIG.find((mod) => mod.id === 'master');
  return master?.subModules.find((sub) => sub.slug === subModuleSlug) || null;
}

export function getMasterChildModule(subModuleSlug, childSlug) {
  const subModule = getMasterSubModule(subModuleSlug);
  if (!subModule) return null;
  return subModule.children.find((child) => child.slug === childSlug) || null;
}

export function getSearchableNavigationItems() {
  const items = [];

  MENU_CONFIG.forEach((main) => {
    items.push({
      id: `main-${main.id}`,
      label: main.label,
      level: 'Main Module',
      hierarchy: [main.label],
      path: getDefaultMainModulePath(main),
    });

    main.subModules.forEach((sub) => {
      items.push({
        id: `sub-${sub.id}`,
        label: sub.label,
        level: 'Sub-Module',
        hierarchy: [main.label, sub.label],
        path: sub.path,
      });

      sub.children.forEach((child) => {
        items.push({
          id: `child-${sub.id}-${child.id}`,
          label: child.label,
          level: 'Child Module',
          hierarchy: [main.label, sub.label, child.label],
          path: child.path,
        });
      });
    });
  });

  return items;
}