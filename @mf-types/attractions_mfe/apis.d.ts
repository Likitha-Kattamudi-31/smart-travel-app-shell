
    export type RemoteKeys = 'attractions_mfe/Attractions';
    type PackageType<T> = T extends 'attractions_mfe/Attractions' ? typeof import('attractions_mfe/Attractions') :any;