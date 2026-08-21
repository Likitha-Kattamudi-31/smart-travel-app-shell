
    export type RemoteKeys = 'navigation_mfe/Navigation';
    type PackageType<T> = T extends 'navigation_mfe/Navigation' ? typeof import('navigation_mfe/Navigation') :any;