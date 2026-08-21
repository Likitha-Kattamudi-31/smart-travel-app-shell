
    export type RemoteKeys = 'itinerary_mfe/Itinerary';
    type PackageType<T> = T extends 'itinerary_mfe/Itinerary' ? typeof import('itinerary_mfe/Itinerary') :any;