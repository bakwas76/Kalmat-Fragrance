import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { BRAND, MANUAL_PAYMENT } from '@/lib/constants';

export const DEFAULT_SETTINGS = {
  store_name: BRAND.name,
  logo_url: '',
  support_email: BRAND.email,
  support_phone: BRAND.phone,
  whatsapp_number: BRAND.whatsapp,
  shipping_info: 'Delivery within 3-5 business days in Pakistan',
  payment_account_name: MANUAL_PAYMENT.accountHolder,
  payment_account_number: MANUAL_PAYMENT.jazzcashNumber,
};
export type StoreSettings = typeof DEFAULT_SETTINGS;

let cache: Promise<StoreSettings> | undefined;
export const loadStoreSettings = () => (cache ??= Promise.resolve(supabase.from('store_settings').select('*').eq('id', 1).maybeSingle())
  .then(({ data, error }) => {
    if (error) cache = undefined;
    return { ...DEFAULT_SETTINGS, ...(data as Partial<StoreSettings> | null) };
  }));

export const clearSettingsCache = () => { cache = undefined; };

/** The admin's settings, with the built-in values until they load or if they cannot. */
export function useStoreSettings(): StoreSettings {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  useEffect(() => { loadStoreSettings().then(setSettings).catch(() => {}); }, []);
  return settings;
}
