/* eslint-disable */
import * as Router from 'expo-router';

export * from 'expo-router';

declare module 'expo-router' {
  export namespace ExpoRouter {
    export interface __routes<T extends string = string> extends Record<string, unknown> {
      StaticRoutes: `/` | `/..\..\api\src\common\parse.helpers` | `/..\..\api\src\modules\export.module` | `/..\src\components\flash` | `/..\src\hooks\useNotifications` | `/_sitemap` | `/auth/login` | `/auth\register` | `/tabs` | `/tabs/` | `/tabs/alerts` | `/tabs/insights` | `/tabs/settings` | `/tabs/weather` | `/tabs\air-quality`;
      DynamicRoutes: `/alert/${Router.SingleRoutePart<T>}`;
      DynamicRouteTemplate: `/alert/[id]`;
    }
  }
}
