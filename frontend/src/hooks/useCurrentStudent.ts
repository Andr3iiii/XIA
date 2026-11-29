import { useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useDemoData } from '@/context/DemoDataContext';
import type { StudentRecord } from '@/types';

export function useCurrentStudent(): StudentRecord | undefined {
  const { user } = useAuth();
  const { students } = useDemoData();

  return useMemo(() => {
    if (!user || user.role !== 'student') return undefined;
    return (
      students.find((s) => s.studentId === user.studentId || s.userId === user.id) ??
      students[0]
    );
  }, [user, students]);
}
