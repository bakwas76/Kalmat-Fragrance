import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import BannerView from './BannerView';
import type { AnnouncementBanner as BannerSettings } from '@/types';

const FALLBACK: BannerSettings = {
  id: 1,
  enabled: false,
  text: '',
  bg_color: '#080808',
  text_color: '#C9A227',
  font_size: 13,
  font_weight: 'normal',
  height: 40,
  padding: 16,
  animation: 'none',
  speed: 'normal',
  text_align: 'center',
  updated_at: '',
};

export default function AnnouncementBanner() {
  const [settings, setSettings] = useState<BannerSettings | null>(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
  const { data, error } = await supabase
    .from("announcement_banner")
    .select("*")
    .eq("id", 1)
    .maybeSingle();


  if (mounted) setSettings((data as BannerSettings) || null);
};
    load();

    const channel = supabase
      .channel('announcement_banner_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'announcement_banner' },
        () => load(),
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, []);


if (!settings) return null;

if (!settings.enabled || !settings.text.trim()) return null;

// The original black/gold default is shown in brand colours; any other
// colour chosen in Admin is respected as-is.
const legacy =
  settings.bg_color.toLowerCase() === '#080808' && settings.text_color.toLowerCase() === '#c9a227';

return (
  <div className="kx-anim-slide-down kx-bar">
    <BannerView settings={legacy ? { ...settings, bg_color: '#A10B2B', text_color: '#F5F5B8' } : settings} />
  </div>
);
  
}

export { FALLBACK };



