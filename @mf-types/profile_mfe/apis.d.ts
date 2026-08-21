
    export type RemoteKeys = 'profile_mfe/Profile';
    type PackageType<T> = T extends 'profile_mfe/Profile' ? typeof import('profile_mfe/Profile') :any;