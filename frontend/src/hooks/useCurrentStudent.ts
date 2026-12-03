import { useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useDemoData } from '@/context/DemoDataContext';
import type { StudentRecord } from '@/types';

export function useCurrentStudent(): StudentRecord | undefined {
  const { user } = useAuth();
  const { students } = useDemoData();

  return useMemo(() => {
    if (!user || user.role !== 'student') return undefined;
    return students.find(
      (s) =>
        (user.studentId && s.studentId === user.studentId) ||
        s.userId === user.id ||
        s.email.toLowerCase() === user.email.toLowerCase()
    );
  }, [user, students]);
}
