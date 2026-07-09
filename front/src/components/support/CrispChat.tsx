'use client';

import { useAuth } from '@/hooks/useAuth';
import { useEffect } from 'react';

declare global {
  interface Window {
    $crisp: unknown[];
    CRISP_WEBSITE_ID: string;
  }
}

export function CrispChat() {
  const { user } = useAuth();

  useEffect(() => {
    // Initialize Crisp
    window.$crisp = [];
    window.CRISP_WEBSITE_ID = 'd0575368-af93-43c7-9eb0-c90e390fde5f';

    const script = document.createElement('script');
    script.src = 'https://client.crisp.chat/l.js';
    script.async = true;
    document.getElementsByTagName('head')[0].appendChild(script);

    // Wait for Crisp to load, then identify user
    script.onload = () => {
      if (user && window.$crisp) {
        // Set user information for better support
        window.$crisp.push(['set', 'user:email', user.email]);
        window.$crisp.push(['set', 'user:nickname', user.nickname || user.email]);

        // Add user metadata
        if (user.id) {
          window.$crisp.push(['set', 'session:data', [[
            ['user_id', user.id],
            ['roles', user.roles.join(', ')],
            ['status', user.status]
          ]]]);
        }
      }
    };

    return () => {
      // Cleanup Crisp on unmount
      if (window.$crisp) {
        window.$crisp.push(['do', 'chat:hide']);
      }
    };
  }, [user]);

  return null;
}
