
    export type RemoteKeys = 'weather_mfe/Weather';
    type PackageType<T> = T extends 'weather_mfe/Weather' ? typeof import('weather_mfe/Weather') :any;