const encodePathParam = (value: string) => encodeURIComponent(value);

const createReadEditRoutes = (basePath: string) => ({
  list: () => basePath,
  detail: (id: string) => `${basePath}/${encodePathParam(id)}`,
  edit: (id: string) => `${basePath}/${encodePathParam(id)}/edit`,
});

const createCrudRoutes = (basePath: string) => ({
  ...createReadEditRoutes(basePath),
  new: () => `${basePath}/new`,
});

export const ROUTE = {
  main: () => '/main',
  register: () => '/register',
  login: () => '/login',
  forgotPassword: () => '/forgot-password',

  history: createReadEditRoutes('/histories'),
  medication: createCrudRoutes('/medications'),
  patient: createCrudRoutes('/patients'),
  schedule: createCrudRoutes('/schedules'),

  careRelationships: {
    list: () => '/care-relationships',
  },

  careInvitations: {
    list: () => '/care-invitations',
    new: () => '/care-invitations/new',
  },

  setting: {
    main: () => '/settings',

    notifications: () => '/settings/notifications',

    profile: {
      edit: () => '/settings/profile/edit',
    },
  },
} as const;
