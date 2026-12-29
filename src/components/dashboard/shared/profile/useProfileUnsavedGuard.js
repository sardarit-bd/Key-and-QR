'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

/**
 * useProfileUnsavedGuard — protects against accidental tab close or in-app navigation
 * while a profile form has unsaved edits.
 */
export default function useProfileUnsavedGuard(isEditing, hasUnsaved) {
  const router = useRouter();
  const dirtyRef = useRef(false);

  useEffect(() => {
    dirtyRef.current = hasUnsaved;
  }, [hasUnsaved]);

  useEffect(() => {
    if (!isEditing) return;

    const handleBeforeUnload = (e) => {
      if (dirtyRef.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isEditing]);

  useEffect(() => {
    const originalPush = router.push;
    const guard = (...args) => {
      if (dirtyRef.current) {
        const leave = window.confirm(
          'You have unsaved changes. Leave without saving?'
        );
        if (!leave) return Promise.resolve(false);
      }
      return originalPush(...args);
    };
    router.push = guard;
    return () => {
      router.push = originalPush;
    };
  }, [router]);
}
