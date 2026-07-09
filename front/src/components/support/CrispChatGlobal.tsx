'use client';

import { useAuth } from '@/hooks/useAuth';
import { useEffect, useState } from 'react';

declare global {
  interface Window {
    $crisp: unknown[];
    CRISP_WEBSITE_ID: string;
  }
}

export function CrispChatGlobal() {
  const { user } = useAuth();
  const [crispReady, setCrispReady] = useState(false);

  useEffect(() => {
    if (window.$crisp) return;

    window.$crisp = [];
    window.CRISP_WEBSITE_ID = 'd0575368-af93-43c7-9eb0-c90e390fde5f';

    window.$crisp.push(['on', 'chat:initiated', () => {
      setCrispReady(true);
    }]);

    const script = document.createElement('script');
    script.src = 'https://client.crisp.chat/l.js';
    script.async = true;
    document.getElementsByTagName('head')[0].appendChild(script);

    return () => {
      if (window.$crisp) {
        window.$crisp.push(['do', 'chat:hide']);
      }
    };
  }, []);

  useEffect(() => {
    if (!window.$crisp || !crispReady) return;

    if (user) {
      window.$crisp.push(['set', 'user:email', user.email]);
      window.$crisp.push(['set', 'user:nickname', user.nickname || user.email]);

      if (user.id) {
        window.$crisp.push(['set', 'session:data', [[
          ['user_id', user.id],
          ['roles', user.roles.join(', ')],
          ['status', user.status]
        ]]]);
      }
    } else {
      window.$crisp.push(['do', 'session:reset']);
    }
  }, [user, crispReady]);

  return null;
}
