import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';

import { DayCountries } from '@/utils/day-countries';
import { createDayStorage } from '@/utils/day-storage';

/**
 * The marked days, loaded from the device and saved after every change.
 *
 * `loaded` is false until the saved days have been read: show nothing the user can change
 * before that. After loading, every new `dayCountries` value is written (see utils/day-storage).
 */
export function useSavedDayCountries() {
    // One per mount. Loading runs in an effect, so static web rendering (no localStorage) never reads.
    const [storage] = useState(() => createDayStorage(AsyncStorage));
    const [dayCountries, setDayCountries] = useState<DayCountries>({});
    const [loaded, setLoaded] = useState(false);
    // The value already in storage, so the loaded days aren't written straight back.
    const storedRef = useRef<DayCountries | null>(null);

    useEffect(() => {
        let active = true;
        storage.load().then((result) => {
            if (!active) return;
            storedRef.current = result.days;
            setDayCountries(result.days);
            setLoaded(true);
        });
        return () => {
            active = false;
        };
    }, [storage]);

    useEffect(() => {
        if (!loaded || dayCountries === storedRef.current) return;
        storedRef.current = dayCountries;
        storage.save(dayCountries);
    }, [storage, loaded, dayCountries]);

    return { loaded, dayCountries, setDayCountries };
}
