
    export type RemoteKeys = 'destination_mfe/Destination';
    type PackageType<T> = T extends 'destination_mfe/Destination' ? typeof import('destination_mfe/Destination') :any;