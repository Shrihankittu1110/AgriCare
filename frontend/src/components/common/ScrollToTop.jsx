import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Scrolls the browser window back to the top whenever the route changes.
 * Skips scrolling when navigating to a hash anchor (e.g. /#features).
 */
export const ScrollToTop = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
};
