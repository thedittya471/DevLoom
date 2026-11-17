import { useEffect } from 'react';
import { useGitStore } from '../stores/gitStore';

export function useGit(autoFetch = true) {
  const store = useGitStore();

  useEffect(() => {
    if (autoFetch && !store.initialized && !store.isLoading) {
      store.fetchStatus().catch(() => {});
    }
  }, [autoFetch, store.initialized, store.isLoading, store.fetchStatus]);

  return {
    ...store,
    hasStagedChanges: store.stagedFiles.length > 0,
    hasUnstagedChanges: store.unstagedFiles.length > 0,
    totalChangesCount: store.status.length,
  };
}
